import { wordKey } from "./model.js";

function openDB() {
  return new Promise((resolve, reject) => {
    if (!globalThis.indexedDB) {
      reject(new Error("当前浏览器无法使用 IndexedDB，无法读写个人词库。"));
      return;
    }
    const request = indexedDB.open("yuzu.personalWords", 1);
    request.onupgradeneeded = () => {
      const store = request.result.createObjectStore("words", {
        keyPath: ["owner", "key"],
      });
      store.createIndex("ordered", ["owner", "order"]);
    };
    request.onerror = () => reject(request.error);
    request.onsuccess = () => {
      const db = request.result;
      db.onversionchange = () => db.close();
      resolve(db);
    };
  });
}

async function transact(mode, work) {
  const db = await openDB();
  try {
    return await new Promise((resolve, reject) => {
      const tx = db.transaction("words", mode);
      tx.oncomplete = () => resolve();
      tx.onabort = () => reject(tx.error || new Error("个人词库操作已取消。"));
      const abort = (error) => {
        reject(error);
        tx.abort();
      };
      try {
        work(tx.objectStore("words"), abort);
      } catch (error) {
        abort(error);
      }
    });
  } finally {
    db.close();
  }
}

function ownerRange(owner) {
  return IDBKeyRange.bound([owner, 0], [owner, Infinity]);
}

export async function loadWords(profileId) {
  let request;
  await transact("readonly", (store) => {
    request = store.index("ordered").getAll(ownerRange(profileId));
  });
  return request.result.reverse().map((row) => row.word);
}

export async function putWords(profileId, words, previous) {
  await transact("readwrite", (store, abort) => {
    // Assign consecutive positions inside the same transaction as the writes.
    // This preserves ordering even for overlapping tabs or a large single paste.
    const last = store
      .index("ordered")
      .openKeyCursor(ownerRange(profileId), "prev");
    last.onsuccess = () => {
      try {
        let order = last.result?.key[1] ?? 0;
        if (
          previous &&
          words.length &&
          wordKey(previous) !== wordKey(words[0])
        ) {
          store.delete([profileId, wordKey(previous)]);
        }
        for (const word of words) {
          store.put({
            owner: profileId,
            key: wordKey(word),
            order: ++order,
            word: {
              ...word,
              ipa: phonetic(word.ipa),
              example: word.example ?? "",
              translation: word.translation ?? "",
            },
          });
        }
      } catch (error) {
        abort(error);
      }
    };
  });
}

export async function deleteWord(profileId, word) {
  await transact("readwrite", (store) =>
    store.delete([profileId, wordKey(word)]),
  );
}

const columns = ["en", "zh", "ipa", "example", "translation"];

function phonetic(value) {
  const text = value
    ?.trim()
    .replace(/^\/+|\/+$/g, "")
    .trim();
  return text ? "/" + text + "/" : "";
}

// A single paste can mix spreadsheet rows, CSV, and plain "take care 保重".
function splitRow(line) {
  const plain = line
    .trim()
    .match(/^([^,，"\t]+?)[^\S\t]+(\p{Script=Han}[^\t]*)$/u);
  if (plain && !line.includes("\t"))
    return [plain[1], ...plain[2].split(/\s{2,}/u)];
  const afterQuote = line.match(/^ *"(?:[^"]|"")*" *([,，\t])/u)?.[1];
  const separator =
    afterQuote ||
    (line.includes("\t") ? "\t" : line.includes(",") ? "," : "，");
  const cells = [];
  let value = "",
    quoted = false,
    closed = false;
  for (let i = 0; i < line.length; i++) {
    const c = line[i];
    if (quoted) {
      if (c !== '"') value += c;
      else if (line[i + 1] === '"') {
        value += '"';
        i++;
      } else {
        quoted = false;
        closed = true;
      }
    } else if (c === separator) {
      cells.push(value.trim());
      value = "";
      closed = false;
    } else if (closed && c.trim()) {
      return [];
    } else if (c === '"' && !value.trim() && !closed) {
      quoted = true;
      value = "";
    } else value += c;
  }
  return quoted ? null : [...cells, value.trim()];
}

function isHeader([en, zh]) {
  return (
    /^(英文(单词)?|英语|单词|en|english|word)$/i.test(en) &&
    /^(中文(释义)?|翻译|词义|释义|zh|chinese|meaning|translation)$/i.test(zh)
  );
}

export function parseImport(text) {
  const lines = text
    .replace(/^\uFEFF/, "")
    .replace(/\r\n?/g, "\n")
    .split("\n");
  const words = [];
  let invalid = 0;
  for (let i = 0; i < lines.length; i++) {
    if (!lines[i].trim()) continue;
    let cells = splitRow(lines[i]);
    if (!cells) {
      // Quoted CSV fields may span lines. Recover after an unclosed quote
      // instead of consuming all subsequent valid records.
      let end = i;
      while (!cells && end + 1 < lines.length) {
        end++;
        if (lines[end].includes('"'))
          cells = splitRow(lines.slice(i, end + 1).join("\n"));
      }
      if (cells?.length) i = end;
    }
    const [en, zh, ipa, example = "", translation = ""] = cells || [];
    if (isHeader([en, zh])) continue;
    if (!en || !zh || cells.length > columns.length || !/[a-z]/i.test(en)) {
      invalid++;
      continue;
    }
    words.push({ en, zh, ipa: phonetic(ipa), example, translation });
  }
  return { words, invalid };
}

export function exportCSV(words) {
  const quote = (s) => '"' + String(s ?? "").replaceAll('"', '""') + '"';
  return [
    "\uFEFF英文,中文,音标,英文例句,中文例句",
    ...words.map((word) =>
      columns
        .map((key) => quote(key === "ipa" ? phonetic(word.ipa) : word[key]))
        .join(","),
    ),
  ].join("\r\n");
}
