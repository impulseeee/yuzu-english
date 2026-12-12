import React, { useEffect, useRef, useState } from "react";
import {
  ChevronLeft,
  Check,
  Delete,
  Lightbulb,
  Play,
  RotateCcw,
  Sparkles,
  Star,
  Turtle,
  Volume2,
} from "lucide-react";
import "./games.css";

const modes = [
  {
    id: "match",
    title: "单词碰碰乐",
    goal: "找到意思相同的中英文卡片。",
    action: "开始配对",
    size: 5,
  },
  {
    id: "spell",
    title: "字母拼拼乐",
    goal: "听一听，把字母拼成单词。",
    action: "开始拼词",
    size: 4,
  },
  {
    id: "order",
    title: "句子小工坊",
    goal: "按课文顺序，拼出完整的句子。",
    action: "开始组句",
    size: 3,
  },
];

function shuffle(items) {
  const arr = [...items];
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

function scramble(items) {
  const result = shuffle(items);
  if (result.every((x, i) => x === items[i])) result.push(result.shift());
  return result;
}

function deck(pool, mode) {
  const seen = new Set();
  const candidates = shuffle(pool).filter((w) => {
    const fields =
      mode.id === "order" ? [w.example, w.translation] : [w.en, w.zh];
    if (fields.some((x) => !x?.trim())) return false;
    if (
      mode.id === "order" &&
      !/^[^\s]+(?:\s+[^\s]+){1,11}$/.test(w.example.trim())
    )
      return false;
    if (mode.id === "spell" && !/^[a-z]{2,13}$/i.test(w.en)) return false;
    const keys = fields.map((x) => x.toLowerCase().replace(/[\s\p{P}]/gu, ""));
    if (keys.some((k) => seen.has(k))) return false;
    keys.forEach((k) => seen.add(k));
    return true;
  });
  return candidates.slice(0, mode.size);
}

function Illustration({ kind }) {
  return (
    <div className={"yg-art yg-" + kind} aria-hidden="true">
      <Sparkles className="yg-spark" size={24} />
      <Star className="yg-spark" size={16} fill="currentColor" />
      {kind === "match" && (
        <>
          <b>Hi!</b>
          <b>你好</b>
        </>
      )}
      {kind === "spell" && (
        <>
          <span>🐱</span>
          <div>
            <b>C</b>
            <b>A</b>
            <b>T</b>
          </div>
        </>
      )}
      {kind === "order" && (
        <>
          <b>I</b>
          <b>❤️</b>
          <b>English</b>
        </>
      )}
    </div>
  );
}

function Match({ words, speak, sound, mark, complete }) {
  const [translated] = useState(() => scramble(words));
  const [picked, pick] = useState(null);
  const [done, setDone] = useState([]);
  const [hint, setHint] = useState(null);
  const [feedback, say] = useState("");
  function select(w, side) {
    if (done.includes(w)) return;
    if (side === "en") speak(w.en);
    if (!picked || picked.side === side) {
      pick(picked?.w === w ? null : { w, side });
      setHint(null);
      say("");
      return;
    }
    setHint(null);
    pick(null);
    if (w !== picked.w) {
      mark(picked.w);
      sound("wrong");
      say("再试一次吧！" + picked.w.en + " 是“" + picked.w.zh + "”。");
      return;
    }
    const next = [...done, w];
    setDone(next);
    if (next.length === words.length) return complete();
    sound("correct");
    say("配对成功！" + w.en + " · " + w.zh);
  }
  return (
    <>
      <Progress n={done.length} total={words.length} unit="对" />
      <h2>找出意思相同的卡片</h2>
      <p>左右各点一张，点英文还能听发音。</p>
      <div className="yg-columns">
        {[words, translated].map((list, column) => {
          const side = column ? "zh" : "en";
          return (
            <div key={side}>
              {list.map((w) => {
                const paired = done.includes(w);
                const selected = picked?.w === w && picked.side === side;
                return (
                  <button
                    key={w.en}
                    lang={column ? "zh-CN" : "en"}
                    disabled={paired}
                    aria-pressed={selected}
                    className={
                      paired ? "yg-paired" : w === hint ? "yg-hint" : ""
                    }
                    onClick={() => select(w, side)}
                  >
                    {paired && <Check size={17} />} {w[side]}
                  </button>
                );
              })}
            </div>
          );
        })}
      </div>
      <div className="yg-feedback" role="status">
        {feedback}
      </div>
      <button
        className="yg-secondary"
        onClick={() => {
          const w = picked?.w || words.find((item) => !done.includes(item));
          setHint(w);
          say("试试这两张卡片，" + w.en + " 和“" + w.zh + "”。");
          speak(w.en, true);
        }}
      >
        <Lightbulb size={19} />
        给我提示
      </button>
    </>
  );
}

function Progress({ n, total, unit }) {
  return (
    <div className="yg-progress">
      <div>
        <div style={{ width: (100 * n) / total + "%" }} />
      </div>
      <span>
        {n} / {total} {unit}
      </span>
    </div>
  );
}

function Assemble({ word, sentence, onNext, speak, mark, sound, last }) {
  const answer = sentence ? word.example.trim() : word.en;
  const target = answer.split(sentence ? /\s+/ : "");
  const [tray] = useState(() => scramble(target));
  const [used, setUsed] = useState([]);
  const [message, setMessage] = useState("");
  const [correct, setCorrect] = useState(false);
  const unit = sentence ? "单词" : "字母";
  const equal = (i, n) => tray[i].toLowerCase() === target[n].toLowerCase();
  function update(next) {
    setUsed(next);
    setMessage("");
  }
  function add(i) {
    if (!correct && !used.includes(i)) update([...used, i]);
  }
  function clue() {
    const wrong = used.findIndex((i, n) => !equal(i, n));
    const prefix = wrong < 0 ? used : used.slice(0, wrong);
    if (prefix.length === tray.length) {
      setMessage("准备好啦，点一下「核对答案」吧！");
      return;
    }
    const idx = tray.findIndex(
      (_, i) => !prefix.includes(i) && equal(i, prefix.length),
    );
    setUsed([...prefix, idx]);
    setMessage(
      "第 " +
        (prefix.length + 1) +
        " 个" +
        unit +
        "是 " +
        target[prefix.length] +
        "。",
    );
  }
  function verify() {
    if (used.length !== tray.length) return;
    const wrong = used.findIndex((i, n) => !equal(i, n));
    if (wrong >= 0) {
      mark(word);
      sound("wrong");
      setUsed(used.slice(0, wrong));
      setMessage(
        (wrong ? "前 " + wrong + " 个都对啦，" : "") +
          "再听一遍，试试别的顺序。",
      );
      return;
    }
    setCorrect(true);
    sound("correct");
    speak(answer);
    setMessage(sentence ? "说得通，拼得对！" : "拼对啦！" + word.ipa);
  }
  useEffect(() => {
    if (correct || sentence) return;
    function key(e) {
      if (
        e.altKey ||
        e.metaKey ||
        e.ctrlKey ||
        e.isComposing ||
        e.repeat ||
        e.target.closest("input, textarea, [contenteditable=true], dialog") ||
        document.querySelector("dialog[open]")
      )
        return;
      if (e.key === "Backspace") {
        e.preventDefault();
        update(used.slice(0, -1));
        return;
      }
      const idx = tray.findIndex(
        (x, i) => !used.includes(i) && x.toLowerCase() === e.key.toLowerCase(),
      );
      if (idx >= 0) add(idx);
    }
    document.addEventListener("keydown", key);
    return () => document.removeEventListener("keydown", key);
  });
  return (
    <>
      <h2>{sentence ? word.translation : word.zh}</h2>
      <p>
        {sentence
          ? "按课文顺序点选单词，组成句子。"
          : "点选字母或用键盘拼出单词。"}
        点已选的{unit}可撤回。
      </p>
      <div className="yg-controls">
        <button className="yg-secondary" onClick={() => speak(answer)}>
          <Volume2 size={19} />
          听发音
        </button>
        <button className="yg-secondary" onClick={() => speak(answer, true)}>
          <Turtle size={20} />
          慢速
        </button>
      </div>
      <div className={sentence ? "yg-phrase" : "yg-letter"}>
        <div className="yg-chips yg-answer" aria-label="我的答案" lang="en">
          {correct ? (
            <strong>{answer}</strong>
          ) : used.length ? (
            used.map((i, n) => (
              <button
                key={i}
                onClick={() => update(used.filter((x) => x !== i))}
                aria-label={"撤回第 " + (n + 1) + " 个" + unit + " " + tray[i]}
              >
                {tray[i]}
              </button>
            ))
          ) : (
            <span>
              从下面选 {tray.length} 个{unit}
            </span>
          )}
        </div>
        {correct ? (
          <div className="yg-example">
            <b lang="en">{sentence ? word.en : word.example}</b>
            <p>{sentence ? word.zh : word.translation}</p>
          </div>
        ) : (
          <div className="yg-chips yg-tray" lang="en">
            {tray.map((token, i) => (
              <button
                disabled={used.includes(i)}
                key={i}
                onClick={() => add(i)}
              >
                {token}
              </button>
            ))}
          </div>
        )}
      </div>
      <div className="yg-feedback" role="status">
        {message}
      </div>
      <div className="yg-controls">
        {correct ? (
          <button className="yg-main" onClick={onNext}>
            {last ? "查看成绩" : "下一题"}
          </button>
        ) : (
          <>
            <button className="yg-secondary" onClick={clue}>
              <Lightbulb size={18} />
              提示
            </button>
            <button
              className="yg-secondary"
              disabled={!used.length}
              onClick={() => update(used.slice(0, -1))}
            >
              <Delete size={19} />
              撤回
            </button>
            <button
              className="yg-main"
              disabled={used.length !== tray.length}
              onClick={verify}
            >
              核对答案
            </button>
          </>
        )}
      </div>
    </>
  );
}

function Round({ mode, words, finish, sound, speak, back, again }) {
  const [index, setIndex] = useState(0);
  const [result, setResult] = useState(null);
  const mistakes = useRef(new Set());
  const reported = useRef(false);
  const panel = useRef(null);
  useEffect(() => {
    panel.current?.focus({ preventScroll: true });
    if (panel.current?.getBoundingClientRect().top < 0)
      panel.current.scrollIntoView({ block: "start" });
  }, [index, result]);
  function complete() {
    if (reported.current) return;
    reported.current = true;
    const wrong = [...mistakes.current];
    const right = words.length - wrong.length;
    const stars = 3 + Math.round((5 * right) / words.length);
    const summary = { right, total: words.length, wrong, words, stars };
    setResult(summary);
    finish(summary);
    sound("win");
  }
  const props = { sound, speak, mark: (word) => mistakes.current.add(word) };
  const last = index === words.length - 1;
  return (
    <div className="yg-session">
      <button className="yg-back" onClick={back}>
        <ChevronLeft />
        返回乐园
      </button>
      <section
        className="yg-panel"
        ref={panel}
        tabIndex={-1}
        aria-label={result ? "闯关成绩" : mode.title}
      >
        {result ? (
          <>
            <div className="yg-trophy" aria-hidden="true">
              🏆
            </div>
            <h1>
              {result.right === result.total
                ? "一轮全对，真棒！"
                : "挑战完成，继续加油！"}
            </h1>
            <div className="yg-summary">
              <span>
                首次答对 {result.right}/{result.total}
              </span>
              <b>
                <Star size={21} fill="currentColor" />+{result.stars} 颗星
              </b>
            </div>
            <p>
              {result.wrong.length
                ? "再听听这些容易混淆的内容吧。"
                : "点下面的内容，再听一遍吧。"}
            </p>
            <div className="yg-review">
              {(result.wrong.length ? result.wrong : words).map((w) => {
                const en = mode.id === "order" ? w.example : w.en;
                return (
                  <button key={en} onClick={() => speak(en)}>
                    <span>
                      <b lang="en">{en}</b>
                      <small>
                        {mode.id === "order" ? w.translation : w.zh}
                      </small>
                    </span>
                    <Volume2 size={20} />
                  </button>
                );
              })}
            </div>
            <div className="yg-controls">
              <button className="yg-secondary" onClick={back}>
                换个游戏
              </button>
              <button className="yg-main" onClick={again}>
                <RotateCcw size={18} />
                再玩一轮
              </button>
            </div>
          </>
        ) : (
          <>
            <h1>{mode.title}</h1>
            {mode.id === "match" ? (
              <Match {...props} words={words} complete={complete} />
            ) : (
              <>
                <Progress n={index + 1} total={words.length} unit="题" />
                <Assemble
                  {...props}
                  key={index}
                  sentence={mode.id === "order"}
                  word={words[index]}
                  last={last}
                  onNext={last ? complete : () => setIndex(index + 1)}
                />
              </>
            )}
          </>
        )}
      </section>
    </div>
  );
}

export default function Games({ pool, speak, finish, onExit, sound }) {
  const [game, setGame] = useState(null);
  const [notice, setNotice] = useState("");
  const run = useRef(0);
  function start(mode) {
    const words = deck(pool, mode);
    if (words.length < (mode.id === "match" ? 2 : 1)) {
      setNotice("当前词库的题目还不够，试试别的游戏吧。");
      return;
    }
    setNotice("");
    setGame({ mode, words, id: ++run.current });
  }
  return (
    <div className="y-games">
      {game ? (
        <Round
          key={game.id}
          mode={game.mode}
          words={game.words}
          speak={speak}
          sound={sound}
          finish={finish}
          again={() => start(game.mode)}
          back={() => setGame(null)}
        />
      ) : (
        <>
          <button className="yg-back" onClick={onExit}>
            <ChevronLeft />
            学习首页
          </button>
          <h1>趣味乐园</h1>
          <p>挑个游戏热热身吧！不计时，答错了可以再试。</p>
          <div className="yg-games">
            {modes.map((mode) => (
              <button
                className="yg-card"
                key={mode.id}
                onClick={() => start(mode)}
              >
                <Illustration kind={mode.id} />
                <div className="yg-info">
                  <h2>{mode.title}</h2>
                  <p>{mode.goal}</p>
                  <span>
                    <Play size={16} fill="currentColor" />
                    {mode.action}
                  </span>
                </div>
              </button>
            ))}
          </div>
          <div className="yg-feedback" role="status">
            {notice}
          </div>
        </>
      )}
    </div>
  );
}
