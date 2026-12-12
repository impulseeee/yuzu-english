import test from "node:test";
import assert from "node:assert/strict";
import {
  parseImport, exportCSV, loadWords, putWords, deleteWord,
} from "../src/wordStore.js";

const word = { en: "turn down", zh: "调低", ipa: "", example: "", translation: "" };

test("识别中英文表头、制表符、空格和中英文逗号，保留空列", () => {
  const text = [
    "\ufeff英文,中文,音标,英文例句,中文例句",
    "turn down\t调低\t\t\t",
    "  take care   保重   ",
    "lemon，柠檬，lɛmən",
    "Word,Meaning,IPA,Example,Translation",
    "go,走,/ɡoʊ/,,走吧。",
    "yes\t是的\tjes\tYes, please.\t好的，谢谢。",
    "",
  ].join("\r\n");
  assert.deepEqual(parseImport(text), { words: [
    word,
    { ...word, en: "take care", zh: "保重" },
    { ...word, en: "lemon", zh: "柠檬", ipa: "/lɛmən/" },
    { ...word, en: "go", zh: "走", ipa: "/ɡoʊ/", translation: "走吧。" },
    { en: "yes", zh: "是的", ipa: "/jes/", example: "Yes, please.", translation: "好的，谢谢。" },
  ], invalid: 0 });
});

test("CSV 导出可重新读取，保留引号、逗号、制表符和例句换行", () => {
  const words = [
    word,
    {en:'yes, please', zh:'好的，谢谢', ipa:'/jɛs pliːz/',
     example:'I said, "Yes, please."\nThen I smiled.', translation:'我说：“好的，谢谢。”\t接着笑了。'},
  ];
  const csv = exportCSV(words);
  assert.ok(csv.startsWith("\ufeff英文,中文"));
  assert.deepEqual(parseImport(csv), { words, invalid: 0 });
  assert.deepEqual(parseImport(exportCSV([])), { words: [], invalid: 0 });
});

test("统计缺列、多余列和错误引号，忽略空行，不吞掉后续有效行", () => {
  const text = [
    "en,zh", " ", "word only", "xxx,", ",中文", "中文,中文",
    'bad,"unclosed', "extra,多余,,,,超出", "turn down,调低",
  ].join("\n");
  assert.deepEqual(parseImport(text), { words: [word], invalid: 6 });
});

test("大型粘贴和同词不同释义均不截断，保留导入顺序", () => {
  const rows = Array.from({length:12001}, (_,i)=>"entry"+i+",词"+i);
  rows.push("turn down,调低", "turn down,拒绝", "Turn down,调低");
  const result = parseImport(rows.join("\n"));
  assert.equal(result.invalid, 0);
  assert.equal(result.words.length, rows.length);
  assert.equal(result.words.at(-2).zh, "拒绝");
  assert.equal(result.words.at(-1).en, "Turn down");
});

test("IndexedDB 不可用时所有读写操作明确报错", async (t) => {
  const desc = Object.getOwnPropertyDescriptor(globalThis, "indexedDB");
  Object.defineProperty(globalThis, "indexedDB", {value:undefined, configurable:true});
  t.after(() => {
    if (desc) Object.defineProperty(globalThis, "indexedDB", desc);
    else delete globalThis.indexedDB;
  });
  await assert.rejects(loadWords("a"), /IndexedDB/);
  await assert.rejects(putWords("a", [word]), /IndexedDB/);
  await assert.rejects(deleteWord("a", word), /IndexedDB/);
});
