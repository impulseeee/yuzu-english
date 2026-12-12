import { android } from "./device";
import React, { useState, useEffect, useMemo } from "react";
import {
  BookOpen,
  BookPlus,
  Check,
  ChevronLeft,
  ChevronRight,
  FileUp,
  Gamepad2,
  Headphones,
  LibraryBig,
  NotebookPen,
  Pencil,
  Plus,
  RefreshCw,
  Search,
  Trash2,
  Volume2,
} from "lucide-react";
import { ages, levels, wordKey, unique, dayKey, reviewItems } from "./model";
import { fits, topics, vocabulary } from "./catalog";
import { personalFor } from "./personal";
import { Fav } from "./Practice";
import WordEditor from "./WordEditor";
import { exportCSV } from "./wordStore";
import { dictionaryInfo, exams, lookup, pageSize } from "./dictionary";
import "./library.css";

function Sound({ w, speak }) {
  return (
    <button
      className="voice"
      aria-label={"朗读 " + w.en}
      onClick={() => speak(w.en)}
    >
      <Volume2 />
    </button>
  );
}
function PageButtons({ offset, setOffset, more, total }) {
  if (!offset && !more) return null;
  return (
    <div className="lex-pages">
      <button
        className="tool"
        disabled={!offset}
        onClick={() => setOffset(offset - pageSize)}
      >
        <ChevronLeft size={17} />
        上一页
      </button>
      <span>
        第 {offset / pageSize + 1}{" "}
        {total ? "/ " + Math.ceil(total / pageSize) : ""} 页
      </span>
      <button
        className="tool"
        disabled={!more}
        onClick={() => setOffset(offset + pageSize)}
      >
        下一页
        <ChevronRight size={17} />
      </button>
    </div>
  );
}
const localFile = location.protocol === "file:";
function Dictionary({
  profile: p,
  query,
  setQuery,
  edit,
  personal,
  save,
  notice,
  speak,
  ready,
}) {
  const [exam, setExam] = useState("");
  const [offset, move] = useState(0);
  const [result, update] = useState(null);
  const [busy, setBusy] = useState(false);
  const [retry, refresh] = useState(0);
  const [info, updateInfo] = useState(null);
  const term = query.trim();
  const known = useMemo(() => new Set(personal.map(wordKey)), [personal]);
  function search(value) {
    setQuery(value);
    setExam("");
    move(0);
  }
  function choose(id) {
    setQuery("");
    setExam(id);
    move(0);
  }
  function page(n) {
    move(n);
    document.querySelector(".lex-search")?.scrollIntoView({ block: "start" });
  }
  useEffect(() => {
    if (localFile) return;
    let current = true;
    dictionaryInfo()
      .then((data) => {
        if (current) updateInfo(data);
      })
      .catch(() => {});
    return () => {
      current = false;
    };
  }, [retry]);
  useEffect(() => {
    let current = true;
    update(null);
    if (localFile || (!term && !exam)) return;
    const timer = setTimeout(
      () => {
        lookup(term, exam, offset)
          .then((data) => {
            if (current) update(data);
          })
          .catch(() => {
            if (current) update({ failed: true });
          });
      },
      exam || offset ? 0 : 260,
    );
    return () => {
      clearTimeout(timer);
      current = false;
    };
  }, [term, exam, offset, retry]);
  const take = ({ en, zh, ipa }) => ({
    en,
    zh: zh.split("\n")[0],
    ipa,
    example: "",
    translation: "",
    personal: true,
    source: "英汉词典",
    level: p.level,
    age: p.age,
  });
  async function add(items) {
    const newItems = unique(items.map(take)).filter(
      (w) => !known.has(wordKey(w)),
    );
    if (!newItems.length || busy) return;
    setBusy(true);
    try {
      await save(newItems);
      notice("已加入「我的新词」 · " + newItems.length + " 个词条");
    } catch (err) {
      notice(
        err.name === "QuotaExceededError"
          ? "设备存储空间不足，请腾出空间后重试。"
          : "未能保存，请检查浏览器是否允许本地存储。",
      );
    } finally {
      setBusy(false);
    }
  }
  const manual = () => edit({ draft: { en: term } });
  if (localFile)
    return (
      <div className="lex-note y-card">
        单文件版支持添加、导入和练习。
        <a href="https://impulseeee.github.io/yuzu-english/">
          打开在线版查词典
        </a>
      </div>
    );
  return (
    <>
      <div className="lex-search y-card">
        <div className="lex-title">
          <h2>英汉词典</h2>
          <span>
            {info ? info.total.toLocaleString("en-US") + " 条释义" : "按需加载"}
          </span>
        </div>
        <label className="search-box">
          <Search />
          <input
            type="search"
            aria-label="输入英文查词典"
            placeholder="输入英文单词或短语，如 take off"
            value={query}
            onChange={(e) => search(e.target.value)}
          />
        </label>
        <div className="chips exam-tabs">
          {Object.entries(exams).map(([id, label]) => (
            <button
              key={id}
              aria-pressed={exam === id}
              onClick={() => choose(exam === id ? "" : id)}
            >
              {label}
            </button>
          ))}
        </div>
      </div>
      {!exam && !term ? (
        <div className="lex-suggest y-card">
          <h2>试试这些词</h2>
          <p>点一个查释义，或从上面选择考试词表。</p>
          <div className="chips">
            {[
              "butterfly",
              "curiosity",
              "take off",
              "serendipity",
              "sustainability",
            ].map((s) => (
              <button key={s} lang="en" onClick={() => search(s)}>
                {s} <ChevronRight size={17} />
              </button>
            ))}
          </div>
        </div>
      ) : !result ? (
        <p className="lex-note" role="status">
          正在查词…
        </p>
      ) : result.failed ? (
        <div className="lex-note y-card" role="alert">
          暂时连不上词典。已添加的词仍可在本机学习。
          <div className="tools">
            <button className="tool" onClick={() => refresh(retry + 1)}>
              重试
            </button>
            <button className="tool" onClick={manual}>
              手动添加
            </button>
          </div>
        </div>
      ) : !result.items.length ? (
        <div className="lex-note y-card" role="status">
          词典里没找到这个词。可以换个拼法，或直接添加。
          <button className="y-btn" onClick={manual}>
            手动添加
          </button>
        </div>
      ) : (
        <>
          <div className="lex-summary">
            <p>
              {exam
                ? exams[exam] + " · " + result.total + " 个词条"
                : "英文前缀匹配"}{" "}
              · 收录首行释义，可编辑
            </p>
            <div className="tools">
              {exam && result.all && (
                <button
                  className="tool"
                  disabled={!ready || busy}
                  onClick={() =>
                    edit({
                      importing: true,
                      initialText: exportCSV(result.all().map(take)),
                    })
                  }
                >
                  <FileUp size={18} />
                  导入整份词表
                </button>
              )}
              <button
                className="tool"
                disabled={
                  !ready ||
                  busy ||
                  result.items.every((w) => known.has(wordKey(take(w))))
                }
                onClick={() => add(result.items)}
              >
                <BookPlus size={18} />
                收下这组
              </button>
            </div>
          </div>
          <div className="word-list">
            {result.items.map((w, i) => {
              const saved = known.has(wordKey(take(w)));
              return (
                <div key={w.en + i} className="word-item lex-item y-card">
                  <div className="lex-head">
                    <Sound {...{ w, speak }} />
                    <div>
                      <strong lang="en">{w.en}</strong>
                      <small>{w.ipa}</small>
                    </div>
                    <button
                      className="tool"
                      disabled={saved || busy || !ready}
                      onClick={() => add([w])}
                    >
                      {saved ? (
                        <>
                          <Check size={17} />
                          已加入
                        </>
                      ) : (
                        <>
                          <Plus size={17} />
                          加入词库
                        </>
                      )}
                    </button>
                  </div>
                  <p>{w.zh}</p>
                  {w.tags.length > 0 && (
                    <small>{w.tags.map((t) => exams[t]).join(" · ")}</small>
                  )}
                </div>
              );
            })}
          </div>
          <PageButtons
            {...{
              offset,
              setOffset: page,
              more: result.more,
              total: result.total,
            }}
          />
        </>
      )}
      <p className="lex-credit">
        词典与考试标签来自{" "}
        <a
          href="https://github.com/skywind3000/ECDICT"
          target="_blank"
          rel="noreferrer"
        >
          ECDICT
        </a>{" "}
        ·{" "}
        <a
          href={
            android
              ? "https://github.com/skywind3000/ECDICT/blob/master/LICENSE"
              : "./ECDICT-LICENSE.txt"
          }
          target="_blank"
          rel="noreferrer"
        >
          MIT 许可
        </a>
        。词典释义和考试分类供参考。
      </p>
    </>
  );
}

function Entry({
  w,
  p,
  speak,
  practice,
  expanded,
  expand,
  isFav,
  toggleFav,
  edit,
  remove,
}) {
  const [confirm, ask] = useState(false);
  const id = wordKey(w),
    entry = p.learned[id];
  const sentence = !!(w.example && w.translation);
  return (
    <div className="word-item y-card">
      <div className="word-line">
        <Sound {...{ w, speak }} />
        <button
          className="entry"
          aria-expanded={expanded === id}
          onClick={() => {
            expand(expanded === id ? null : id);
            ask(false);
          }}
        >
          <span>
            <strong lang="en">{w.en}</strong>
            {w.ipa && <small>{w.ipa}</small>}
          </span>
          <b>{w.zh}</b>
          <small>
            {entry
              ? entry.due <= dayKey()
                ? "待复习"
                : "下次 " + entry.due.slice(5)
              : ""}
          </small>
          <ChevronRight size={18} />
        </button>
        <Fav {...{ w, isFav, toggleFav }} />
      </div>
      {expanded === id && (
        <div className="word-extra">
          {w.example && (
            <button onClick={() => speak(w.example)} lang="en">
              {w.example} <Volume2 size={20} />
            </button>
          )}
          {w.translation && <p>{w.translation}</p>}
          <p className="word-source">
            L{w.level + 1} · {ages[w.age]?.name || "通用"} · {w.source}
          </p>
          <div className="tools">
            <button className="tool" onClick={() => practice("speak", [w])}>
              {sentence ? "跟读这句" : "跟读单词"}
            </button>
            {w.personal && (
              <>
                <button className="tool" onClick={() => edit({ draft: w })}>
                  <Pencil size={16} />
                  编辑
                </button>
                <button className="tool" onClick={() => ask(true)}>
                  <Trash2 size={16} />
                  删除
                </button>
              </>
            )}
          </div>
          {confirm && (
            <div role="alert">
              <p>从本档案删除这条新词和对应记录？</p>
              <div className="tools">
                <button className="tool" onClick={() => ask(false)}>
                  取消
                </button>
                <button className="tool" onClick={() => remove(w)}>
                  确认删除
                </button>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

export default function Library({
  profile: p,
  words,
  personal,
  save,
  ready,
  failed,
  speak,
  toggleFav,
  isFav,
  practice,
  notice,
}) {
  const [section, switchTo] = useState("all");
  const [editor, edit] = useState(null);
  const [query, search] = useState("");
  const [dictQuery, setDict] = useState("");
  const [tab, select] = useState(0);
  const [expanded, expand] = useState(null);
  const [max, setMax] = useState(16);
  const [age, chooseAge] = useState(-1),
    [level, chooseLevel] = useState(-1),
    [topic, chooseTopic] = useState("");
  const mine = section === "mine";
  function filter(a, l, t = "") {
    chooseAge(a);
    chooseLevel(l);
    chooseTopic(t);
    setMax(16);
    expand(null);
  }
  function reset() {
    filter(-1, -1);
    search("");
    select(0);
  }
  function show(id, term = "") {
    switchTo(id);
    reset();
    setDict(term);
  }
  async function submit(rows) {
    const previous = editor.draft?.personal ? editor.draft : null;
    await save(rows, previous);
    show("mine");
    notice(previous ? "单词已更新" : "已加入 " + rows.length + " 个新词");
  }
  async function remove(w) {
    try {
      await save([], w);
      expand(null);
      notice("已从个人词库删除");
    } catch {
      notice("删除失败，请重试");
    }
  }
  const scoped = useMemo(() => {
    if (mine) return personalFor(personal, age, level);
    if (age === -1 && level === -1 && !topic) return words;
    const base = vocabulary(age, level, topic);
    return topic
      ? base
      : unique([...personalFor(personal, age, level), ...base]);
  }, [age, level, topic, words, personal, mine]);
  const tabs = [
    mine ? "全部新词" : "全部词条",
    "已收藏",
    "已学习",
    "待复习",
    "错词本",
  ];
  const filtered = useMemo(
    () => [
      scoped,
      scoped.filter(isFav),
      scoped.filter((w) => p.learned[wordKey(w)]),
      reviewItems(p, scoped),
      scoped.filter((w) => p.learned[wordKey(w)]?.errors > 0),
    ],
    [scoped, p.learned, p.fav, dayKey()],
  );
  const key = query.trim().toLowerCase();
  const matches = key
    ? filtered[tab].filter(
        (w) => w.en.toLowerCase().includes(key) || w.zh.includes(key),
      )
    : filtered[tab];
  const available = topics.filter((t) => fits(t, age, level));
  const empty = [
    "当前筛选下没有词条。",
    "点击爱心，就能把单词收进这里。",
    "学完一课或一轮练习，单词会出现在这里。",
    "今天没有到期的词。",
    "目前还没有错词。",
  ];
  return (
    <section className="browse library">
      <div className="page-heading">
        <div>
          <h1>我的词库</h1>
          <p>随时查词、添加或导入，个人词库保存在本机。</p>
        </div>
        <div className="tools">
          <button
            className="tool"
            disabled={!ready}
            onClick={() => edit({ importing: true })}
          >
            <FileUp size={19} />
            导入与导出
          </button>
          <button
            className="y-btn"
            disabled={!ready}
            onClick={() =>
              edit({
                draft: { en: section === "dictionary" ? dictQuery : query },
              })
            }
          >
            <Plus size={20} />
            添加单词
          </button>
        </div>
      </div>
      {failed && (
        <p role="alert">
          浏览器无法读取个人词库，请检查本站存储权限。内置课程仍可使用。
        </p>
      )}
      <div className="lex-nav" role="group" aria-label="词库分类">
        {[
          ["all", LibraryBig, "学习词库", words.length],
          ["mine", NotebookPen, "我的新词", personal.length],
          ["dictionary", BookOpen, "英汉词典", localFile ? "在线" : "查词拓展"],
        ].map(([id, Icon, name, count]) => (
          <button
            key={id}
            aria-pressed={section === id}
            onClick={() => show(id)}
          >
            <Icon size={20} />
            {name}
            <small>{count}</small>
          </button>
        ))}
      </div>
      {section === "dictionary" ? (
        <Dictionary
          profile={p}
          query={dictQuery}
          setQuery={setDict}
          {...{ personal, save, edit, notice, speak, ready }}
        />
      ) : mine && !personal.length ? (
        <div className="empty lex-empty y-card">
          <BookPlus size={44} />
          <h2>把遇到的新词变成练习</h2>
          <p>从词典收录、手动添加，或一次导入整份单词表。</p>
          <button className="y-btn" onClick={() => show("dictionary")}>
            去查词
          </button>
        </div>
      ) : (
        <>
          <div className="word-scope y-card">
            <select
              aria-label="词库年龄"
              value={age}
              onChange={(e) => filter(Number(e.target.value), level)}
            >
              <option value={-1}>不限年龄</option>
              {ages.map((a, i) => (
                <option key={i} value={i}>
                  {a.name} · {a.range}
                </option>
              ))}
            </select>
            <select
              aria-label="词库水平"
              value={level}
              onChange={(e) => filter(age, Number(e.target.value))}
            >
              <option value={-1}>全部水平</option>
              {levels.map((l, i) => (
                <option key={i} value={i}>
                  L{i + 1} · {l}
                </option>
              ))}
            </select>
            {!mine && (
              <select
                aria-label="词条主题"
                value={topic}
                onChange={(e) => filter(age, level, e.target.value)}
              >
                <option value="">全部主题</option>
                {[true, false].map((pack) => (
                  <optgroup
                    key={String(pack)}
                    label={pack ? "拓展词包" : "随课词汇"}
                  >
                    {available
                      .filter((t) => !!t.pack === pack)
                      .map((t) => (
                        <option key={t.id} value={t.id}>
                          {t.icon} {t.title} · L{t.level + 1}
                        </option>
                      ))}
                  </optgroup>
                ))}
              </select>
            )}
            <button
              className="tool"
              onClick={() => {
                filter(p.age, p.level);
                search("");
              }}
            >
              我的分级
            </button>
            <button className="tool" onClick={reset}>
              重置筛选
            </button>
          </div>
          <div className="toolstrip">
            <div className="chips">
              {tabs.map((l, i) => (
                <button
                  key={l}
                  aria-pressed={i === tab}
                  onClick={() => {
                    select(i);
                    search("");
                    expand(null);
                    setMax(16);
                  }}
                >
                  {l} {filtered[i].length}
                </button>
              ))}
            </div>
            <label className="search-box">
              <Search size={20} />
              <input
                type="search"
                aria-label="输入英文或中文"
                placeholder="输入英文或中文"
                onKeyDown={(e) => {
                  if (
                    e.key === "Enter" &&
                    !e.nativeEvent.isComposing &&
                    /[a-z]/i.test(key) &&
                    !localFile
                  )
                    show("dictionary", query);
                }}
                value={query}
                onChange={(e) => {
                  search(e.target.value);
                  setMax(16);
                }}
              />
            </label>
          </div>
          <div className="lex-summary">
            {key ? (
              <p>
                找到 {matches.length} 条{" "}
                {/[a-z]/i.test(key) && (
                  <button
                    className="lex-jump"
                    onClick={() => show("dictionary", query)}
                  >
                    去英汉词典查词 <ChevronRight size={16} />
                  </button>
                )}
              </p>
            ) : (
              <p>
                {mine
                  ? "点开词条可编辑或删除"
                  : "练习后按记忆间隔复习，错词当天可重练。"}
              </p>
            )}
            <div className="tools">
              {mine && (
                <>
                  <button
                    className="tool"
                    disabled={!matches.length}
                    onClick={() => practice("listen", matches)}
                  >
                    <Headphones size={17} />
                    听力练习
                  </button>
                  <button
                    className="tool"
                    disabled={!matches.length}
                    onClick={() => practice("games", matches)}
                  >
                    <Gamepad2 size={18} />
                    玩新词游戏
                  </button>
                </>
              )}
              <button
                className="tool lex-practice"
                disabled={!matches.length}
                onClick={() => practice("review", matches)}
              >
                <RefreshCw size={18} />
                练习当前列表
              </button>
            </div>
          </div>
          <div className="word-list">
            {matches.slice(0, max).map((w) => (
              <Entry
                key={wordKey(w)}
                {...{
                  p,
                  w,
                  speak,
                  practice,
                  expanded,
                  expand,
                  isFav,
                  toggleFav,
                  edit,
                  remove,
                }}
              />
            ))}
          </div>
          {matches.length > max && (
            <button className="show-more" onClick={() => setMax(max + 32)}>
              查看更多
            </button>
          )}
          {!matches.length && (
            <div className="empty y-card">
              <p>{key ? "没有找到匹配的单词。" : empty[tab]}</p>
              <button className="y-btn" onClick={reset}>
                重置筛选
              </button>
            </div>
          )}
        </>
      )}
      {editor && (
        <WordEditor
          {...editor}
          profile={p}
          personal={personal}
          onSave={submit}
          onClose={() => edit(null)}
        />
      )}
    </section>
  );
}
