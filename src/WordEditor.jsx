import { android } from "./device";
import React, {
  useDeferredValue,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import {
  Check,
  ChevronLeft,
  ChevronRight,
  Download,
  FileUp,
  PenLine,
  X,
} from "lucide-react";
import { ages, levels, wordKey } from "./model.js";
import { parseImport, exportCSV } from "./wordStore.js";
import "./word-editor.css";

const sample =
  "sunrise,日出,/ˈsʌnraɪz/,We watched the sunrise.,我们看了日出。\ntake care,保重";
const pageSize = 4;

function fields(word = {}) {
  const clean = (value) => String(value ?? "").trim();
  const sound = clean(word.ipa)
    .replace(/^\/+|\/+$/g, "")
    .trim();
  return {
    en: clean(word.en),
    zh: clean(word.zh),
    ipa: sound ? "/" + sound + "/" : "",
    example: clean(word.example),
    translation: clean(word.translation),
  };
}

function review(text, known) {
  const result = { words: [], invalid: 0, duplicates: 0 };
  if (!text.trim()) return result;
  const parsed = parseImport(text);
  const seen = new Set();
  result.invalid = parsed.invalid;
  for (const row of parsed.words) {
    const word = fields(row);
    const key = wordKey(word);
    if (known.has(key) || seen.has(key)) {
      result.duplicates++;
    } else {
      seen.add(key);
      result.words.push(word);
    }
  }
  return result;
}

function Preview({ data, page, setPage, pending }) {
  if (pending) return <p role="status">正在核对词条…</p>;
  const { words, duplicates, invalid } = data;
  const count = Math.ceil(words.length / pageSize);
  const index = Math.min(page, Math.max(count - 1, 0));
  return (
    <div className="we-preview">
      <div className="we-stats" role="status">
        <b>可导入 {words.length} 条</b>
        {duplicates > 0 && <span>跳过重复 {duplicates} 条</span>}
        {invalid > 0 && <strong>无效 {invalid} 行</strong>}
      </div>
      {invalid > 0 && (
        <p>
          无效行不会导入。请检查英文和中文是否齐全，含英文逗号的字段需用英文双引号括起来。
        </p>
      )}
      {duplicates > 0 && <p>同词同义保留已有记录，文件内重复时保留第一条。</p>}
      {words.length > 0 && (
        <div className="we-preview-rows" aria-label="导入预览">
          {words.slice(index * pageSize, (index + 1) * pageSize).map((w) => (
            <div key={wordKey(w)}>
              <div>
                <b lang="en">{w.en}</b> {w.ipa && <span>{w.ipa}</span>}
              </div>
              <span>{w.zh}</span>
            </div>
          ))}
          {count > 1 && (
            <div className="we-pager">
              <button
                type="button"
                disabled={!index}
                aria-label="上一页预览"
                onClick={() => setPage(index - 1)}
              >
                <ChevronLeft />
              </button>
              <span>
                预览 {index + 1} / {count}
              </span>
              <button
                type="button"
                disabled={index + 1 === count}
                aria-label="下一页预览"
                onClick={() => setPage(index + 1)}
              >
                <ChevronRight />
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

export default function WordEditor({
  profile,
  draft,
  importing,
  initialText = "",
  onSave,
  onClose,
  personal = [],
}) {
  const editing = !!draft?.personal;
  const [batch, setBatch] = useState(!!importing && !editing);
  const [word, setWord] = useState(() =>
    fields(typeof draft === "string" ? { en: draft } : draft || {}),
  );
  const [age, setAge] = useState(
    editing ? (draft.age ?? profile.age) : profile.age,
  );
  const [level, setLevel] = useState(
    editing ? (draft.level ?? profile.level) : profile.level,
  );
  const [text, setText] = useState(initialText);
  const [page, setPage] = useState(0);
  const [reading, setReading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [download, setDownload] = useState(false);
  const ref = useRef(null);
  const fileRef = useRef(null);
  const submitting = useRef(false);
  const known = useMemo(() => new Set(personal.map(wordKey)), [personal]);
  const deferred = useDeferredValue(text);
  const preview = useMemo(() => review(deferred, known), [deferred, known]);
  const pending = reading || text !== deferred;
  const normalized = fields(word);
  const key = wordKey(normalized);
  const duplicate = known.has(key) && !(editing && key === wordKey(draft));

  useEffect(() => {
    const dialog = ref.current;
    dialog.showModal();
    return () => dialog.close();
  }, []);

  function close() {
    if (!submitting.current) onClose();
  }

  function switchMode(next) {
    setBatch(next);
    setError("");
    setDownload(false);
    ref.current.scrollTop = 0;
  }

  function updateText(next) {
    setText(next);
    setPage(0);
    setError("");
  }

  async function readFile(file) {
    if (!file || reading || submitting.current) return;
    if (!/\.(csv|txt)$/i.test(file.name)) {
      setError("请选择 CSV 或 TXT 文件，也可以直接粘贴词条。");
      return;
    }
    setReading(true);
    setError("");
    try {
      const contents = new TextDecoder("utf-8", { fatal: true }).decode(
        await file.arrayBuffer(),
      );
      if (!contents.trim()) {
        setError("文件是空的，请换一个文件。");
      } else {
        updateText((old) => (old.trim() ? old + "\n" + contents : contents));
      }
    } catch {
      setError("未能读取文件，请另存为 UTF-8 编码的 CSV 或 TXT 文件后重试。");
    } finally {
      setReading(false);
    }
  }

  function exportWords() {
    try {
      const csv = exportCSV(personal);
      if (android) {
        android.exportCsv(csv);
        setError("");
        return;
      }
      const href = URL.createObjectURL(
        new Blob([csv], { type: "text/csv;charset=utf-8" }),
      );
      const link = document.createElement("a");
      link.href = href;
      link.download = "柚子英语-个人词库.csv";
      document.body.appendChild(link);
      link.click();
      link.remove();
      setTimeout(() => URL.revokeObjectURL(href), 30000);
      setDownload(true);
      setError("");
    } catch {
      setError("暂时无法导出，请检查浏览器的下载权限后重试。");
    }
  }

  async function submit(event) {
    event.preventDefault();
    if (submitting.current || (batch && pending)) return;
    if (!batch) {
      if (!/[a-z]/i.test(normalized.en))
        return setError("请填写英文单词或短语。");
      if (!normalized.zh) return setError("请填写中文释义。");
      if (duplicate) return;
    }
    const rows = batch ? preview.words : [normalized];
    if (!rows.length) return setError("请先添加有效的新词条。");
    submitting.current = true;
    setSaving(true);
    setError("");
    try {
      await onSave(
        rows.map((w) => ({
          ...w,
          age,
          level,
          personal: true,
          source: "自添词",
        })),
      );
    } catch (err) {
      setError(
        err?.name === "QuotaExceededError"
          ? "设备存储空间不足。请先腾出空间，再重试保存。"
          : "保存失败，输入内容已保留。" +
              (/[\u4e00-\u9fff]/.test(err?.message)
                ? err.message
                : "请检查浏览器是否允许本站存储数据，然后重试。"),
      );
      submitting.current = false;
      setSaving(false);
      return;
    }
    onClose();
  }

  function input(name, title, placeholder, optional = false) {
    return (
      <label>
        {title}
        {optional && <small>选填</small>}
        <input
          type="text"
          name={name}
          placeholder={placeholder}
          autoComplete="off"
          required={!optional}
          value={word[name]}
          onChange={(e) => {
            setWord({ ...word, [name]: e.target.value });
            setError("");
          }}
        />
      </label>
    );
  }

  return (
    <dialog
      ref={ref}
      className="modal word-editor"
      aria-labelledby="we-title"
      onCancel={(e) => {
        e.preventDefault();
        close();
      }}
      onClick={(e) => {
        if (e.target === ref.current) close();
      }}
    >
      <form className="modal-content" onSubmit={submit}>
        <div className="y-heading">
          <h2 id="we-title">{editing ? "编辑单词" : "添加单词"}</h2>
          <button
            type="button"
            className="icon-y"
            aria-label="关闭"
            onClick={close}
            disabled={saving}
          >
            <X />
          </button>
        </div>
        <fieldset disabled={saving}>
          {!editing && (
            <div className="we-modes" role="group" aria-label="添加方式">
              <button
                type="button"
                aria-pressed={!batch}
                onClick={() => switchMode(false)}
              >
                <PenLine />
                手动添加
              </button>
              <button
                type="button"
                aria-pressed={batch}
                onClick={() => switchMode(true)}
              >
                <FileUp />
                批量导入
              </button>
            </div>
          )}
          {batch ? (
            <section>
              <div className="we-file">
                <input
                  type="file"
                  accept=".csv,.txt,text/plain,text/csv"
                  hidden
                  ref={fileRef}
                  onChange={(e) => {
                    const file = e.target.files?.[0];
                    e.target.value = "";
                    readFile(file);
                  }}
                />
                <button
                  type="button"
                  className="tool"
                  onClick={() => fileRef.current.click()}
                  disabled={reading}
                >
                  <FileUp />
                  {reading ? "正在读取…" : "选择 CSV / TXT 文件"}
                </button>
                <p>支持 UTF-8 编码。多次选取会追加到下方。</p>
              </div>
              <div className="we-paste">
                <label htmlFor="we-batch">粘贴词条</label>
                {text ? (
                  <button
                    type="button"
                    onClick={() => updateText("")}
                    disabled={reading}
                  >
                    清空输入
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() => updateText(sample)}
                    disabled={reading}
                  >
                    填入示例
                  </button>
                )}
              </div>
              <textarea
                id="we-batch"
                aria-describedby="we-format"
                rows={4}
                spellCheck={false}
                placeholder={sample}
                value={text}
                onChange={(e) => updateText(e.target.value)}
                readOnly={reading}
              />
              <p id="we-format">
                每行一词，用逗号或制表符分隔。按英文、中文、音标、英文例句、中文例句的顺序填写，后
                3 项可省略。
              </p>
              {text.trim() && (
                <Preview
                  data={preview}
                  pending={pending}
                  page={page}
                  setPage={setPage}
                />
              )}
            </section>
          ) : (
            <div className="we-inputs">
              <div className="we-pair">
                {input("en", "英文单词或短语", "sunrise")}
                {input("zh", "中文释义", "日出")}
              </div>
              {duplicate && (
                <p role="alert">
                  个人词库已有相同词条，可以换个释义或直接编辑已有记录。
                </p>
              )}
              {input("ipa", "音标", "/ˈsʌnraɪz/", true)}
              {input("example", "英文例句", "We watched the sunrise.", true)}
              {input("translation", "例句翻译", "我们看了日出。", true)}
            </div>
          )}
          <div className="we-pair">
            <label>
              年龄段
              <select
                value={age}
                onChange={(e) => setAge(Number(e.target.value))}
              >
                <option value={-1}>不限年龄</option>
                {ages.map(({ name, range }, i) => (
                  <option key={i} value={i}>
                    {name} · {range}
                  </option>
                ))}
              </select>
            </label>
            <label>
              英语水平
              <select
                value={level}
                onChange={(e) => setLevel(Number(e.target.value))}
              >
                {levels.map((name, i) => (
                  <option key={i} value={i}>
                    L{i + 1} · {name}
                  </option>
                ))}
              </select>
            </label>
          </div>
          <div className="we-local">
            <p>仅保存在本机的「{profile.name}」档案中。</p>
            <button
              type="button"
              onClick={exportWords}
              disabled={!personal.length}
            >
              <Download />
              导出个人词库（{personal.length}）
            </button>
            {download && <p role="status">已请求下载 CSV 文件。</p>}
          </div>
        </fieldset>
        <div className="we-actions">
          {error && <p role="alert">{error}</p>}
          <button
            type="submit"
            className="y-btn"
            disabled={
              saving || (batch ? pending || !preview.words.length : duplicate)
            }
          >
            <Check />
            {saving
              ? "正在保存…"
              : batch
                ? pending
                  ? "正在核对…"
                  : "导入 " + preview.words.length + " 条"
                : editing
                  ? "保存修改"
                  : "加入个人词库"}
          </button>
        </div>
      </form>
    </dialog>
  );
}
