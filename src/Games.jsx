import { android } from "./device";
import React, { useEffect, useRef, useState } from "react";
import {
  ChevronLeft,
  ChevronDown,
  Map,
  Gamepad2,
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

import { ages, levels } from "./model";
import {
  gameModes,
  gameStages,
  scramble,
  gameDeck,
  hasExample,
  stageResult,
} from "./gameLogic";
import { Adventure, Memory, FindWord, Stars } from "./Adventure";
import { Art } from "./Home";

function Illustration({ kind }) {
  return (
    <div className={"yg-art yg-" + kind} aria-hidden="true">
      <Sparkles className="yg-spark" size={24} />
      <Star className="yg-spark" size={16} fill="currentColor" />
      {kind === "memory" && (
        <>
          <b>?</b>
          <b>?</b>
        </>
      )}
      {kind === "treasure" && (
        <>
          <Art name="listen" />
          <span>💎</span>
        </>
      )}
      {kind === "cloze" && (
        <>
          <b>
            We <em>___</em>!
          </b>
          <span>🔎</span>
        </>
      )}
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

function Match({ words, speak, sound, mark, complete, canSpeak }) {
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
      <p>
        左右各点一张
        {canSpeak ? "，点英文还能听发音。" : "，把英文和中文配成对。"}
      </p>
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

function Assemble({
  word,
  sentence,
  onNext,
  speak,
  mark,
  sound,
  last,
  canSpeak,
}) {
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
        (wrong ? "前 " + wrong + " 个都对啦，" : "") + "试试别的顺序吧。",
      );
      return;
    }
    setCorrect(true);
    sound("correct");
    speak(answer);
    setMessage(sentence ? "说得通，拼得对！" : "拼对啦！" + (word.ipa || ""));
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
          ? "按例句顺序点选单词，组成句子。"
          : "点选字母或用键盘拼出单词。"}
        点已选的{unit}可撤回。
      </p>
      {canSpeak && (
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
      )}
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
          (sentence || hasExample(word)) && (
            <div className="yg-example">
              <b lang="en">{sentence ? word.en : word.example}</b>
              <p>{sentence ? word.zh : word.translation}</p>
            </div>
          )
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

function poolHint(mode, words) {
  const count = words.filter((w) => w.personal).length;
  if (count) {
    const extra = words.length - count;
    return `我的新词 ${count} 个` + (extra ? ` · 搭配 ${extra} 个分级词` : "");
  }
  if (mode.id === "spell") return "拼词需要 2～13 个英文字母，本轮使用分级词。";
  if (mode.id === "order" || mode.id === "cloze")
    return "新词暂无适用的双语例句，本轮使用分级词。";
  return "暂无适合的新词，本轮使用分级词。";
}

function Round({
  mode,
  words,
  pool,
  finish,
  sound,
  speak,
  back,
  again,
  advance,
  best,
  autoplay,
  personal,
}) {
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
    const summary = stageResult(mode, words, mistakes.current);
    setResult(summary);
    finish(summary);
    sound("win");
  }
  const canSpeak = Boolean(
    android || (window.speechSynthesis && window.SpeechSynthesisUtterance),
  );
  const props = {
    sound,
    canSpeak,
    speak: canSpeak ? speak : () => {},
    mark: (word) => mistakes.current.add(word),
  };
  const last = index === words.length - 1;
  const sentence = mode.id === "order" || mode.id === "cloze";
  const stage = mode.stageId;
  const Item =
    mode.id === "treasure" || mode.id === "cloze" ? FindWord : Assemble;
  return (
    <div className="yg-session">
      <button className="yg-back" onClick={back}>
        <ChevronLeft />
        {stage ? "返回地图" : "返回乐园"}
      </button>
      <section
        className="yg-panel"
        ref={panel}
        tabIndex={-1}
        aria-label={result ? "闯关成绩" : mode.title}
      >
        {result ? (
          <>
            {stage ? (
              <div className="ya-result">
                <Stars count={result.stageStars} size={42} />
                <p>
                  第 {stage} 关 · 本次 {result.stageStars} 星 · 最高{" "}
                  {Math.max(best, result.stageStars)} 星
                </p>
              </div>
            ) : (
              <div className="yg-trophy" aria-hidden="true">
                🏆
              </div>
            )}
            <h1>
              {stage === gameStages.length
                ? "恭喜，全部通关！"
                : result.right === result.total
                  ? "一轮全对，真棒！"
                  : "挑战完成，继续加油！"}
            </h1>
            <div className="yg-summary">
              <span>
                {mode.id === "memory" ? "记住搭档" : "首次答对"} {result.right}/
                {result.total}
              </span>
              <b>
                <Star size={21} fill="currentColor" />+{result.stars} 颗奖励星
              </b>
            </div>
            <p>
              {result.wrong.length ? "错题回顾" : "本轮回顾"}
              {canSpeak && " · 点一下再听一遍。"}
            </p>
            <div className="yg-review">
              {(result.wrong.length ? result.wrong : words).map((w) => {
                const en = sentence ? w.example : w.en;
                return (
                  <button
                    key={en}
                    disabled={!canSpeak}
                    onClick={() => speak(en)}
                  >
                    <span>
                      <b lang="en">{en}</b>
                      <small>{sentence ? w.translation : w.zh}</small>
                    </span>
                    {canSpeak && <Volume2 size={20} />}
                  </button>
                );
              })}
            </div>
            <div className="yg-controls">
              <button className="yg-secondary" onClick={back}>
                {stage ? "查看地图" : "换个游戏"}
              </button>
              <button
                className={advance ? "yg-secondary" : "yg-main"}
                onClick={again}
              >
                <RotateCcw size={18} />
                {stage ? "再玩本关" : "再玩一轮"}
              </button>
              {advance && (
                <button className="yg-main" onClick={advance}>
                  下一关
                </button>
              )}
            </div>
          </>
        ) : (
          <>
            <h1>
              {stage ? "第 " + stage + " 关 · " : ""}
              {mode.title}
            </h1>
            {personal && <p className="yg-pool">{poolHint(mode, words)}</p>}
            {mode.id === "memory" ? (
              <Memory {...props} words={words} complete={complete} />
            ) : mode.id === "match" ? (
              <Match {...props} words={words} complete={complete} />
            ) : (
              <>
                <Progress n={index + 1} total={words.length} unit="题" />
                <Item
                  mode={mode}
                  pool={pool}
                  autoplay={autoplay}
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

export default function Games({
  pool,
  custom,
  speak,
  finish,
  onExit,
  sound,
  profile = {},
  progress = {},
  open,
  autoplay = true,
}) {
  const personal = Array.isArray(custom);
  const [game, setGame] = useState(null);
  const [free, setFree] = useState(personal);
  const [notice, setNotice] = useState("");
  const run = useRef(0);
  function start(mode) {
    const words = gameDeck(pool, mode, custom);
    if (words.length < (["memory", "match"].includes(mode.id) ? 2 : 1)) {
      setNotice("这个分级的题目还不够，请切换分级再试。");
      return;
    }
    setNotice("");
    const usePersonal = personal && !mode.stageId;
    const choices =
      usePersonal && words.length >= 3
        ? words
        : mode.id === "cloze"
          ? pool.filter(hasExample)
          : pool;
    setGame({
      mode,
      words,
      pool: choices,
      personal: usePersonal,
      id: ++run.current,
    });
    window.scrollTo(0, 0);
  }
  function back() {
    setGame(null);
    setNotice("");
    window.scrollTo(0, 0);
  }
  const next = game?.mode.stageId && gameStages[game.mode.stageId];
  return (
    <div className="y-games">
      {game ? (
        <Round
          key={game.id}
          {...game}
          speak={speak}
          sound={sound}
          finish={finish}
          best={progress[game.mode.stageId] || 0}
          autoplay={autoplay}
          again={() => start(game.mode)}
          back={back}
          advance={next ? () => start(next) : null}
        />
      ) : (
        <>
          <div className="ya-bar">
            <button className="yg-back" onClick={onExit}>
              <ChevronLeft />
              学习首页
            </button>
            <button
              className="ya-track"
              onClick={() => open("path")}
              aria-label="切换年龄和水平"
            >
              {ages[profile.age]?.name || "不限年龄"} ·{" "}
              {levels[profile.level ?? 0]} <ChevronDown size={16} />
            </button>
          </div>
          <div className="ya-switch">
            <h1>{personal && free ? "我的新词" : "趣味乐园"}</h1>
            <div role="group" aria-label="游戏模式">
              <button
                aria-pressed={!free}
                onClick={() => {
                  setFree(false);
                  setNotice("");
                }}
              >
                <Map size={20} />
                闯关地图
              </button>
              <button
                aria-pressed={free}
                onClick={() => {
                  setFree(true);
                  setNotice("");
                }}
              >
                <Gamepad2 size={20} />
                自由玩
              </button>
            </div>
          </div>
          {!free ? (
            <Adventure progress={progress} start={start} />
          ) : (
            <>
              <p>
                {personal
                  ? custom.length
                    ? "优先练习选中的 " +
                      custom.length +
                      " 个新词。组句和填空需要双语例句，题量不足时会搭配分级词。"
                    : "还没有新词，先用分级词试试吧。"
                  : "六种玩法随心挑。不计时，答错了可以再试。"}
              </p>
              <div className="yg-games">
                {gameModes.map((mode) => (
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
            </>
          )}
        </>
      )}
      {notice && (
        <div className="yg-feedback" role="status">
          {notice}
        </div>
      )}
    </div>
  );
}
