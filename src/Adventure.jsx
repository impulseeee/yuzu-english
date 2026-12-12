import { android } from "./device";
import React, { useEffect, useRef, useState } from "react";
import {
  Check,
  ChevronRight,
  Eye,
  EyeOff,
  Lightbulb,
  LockKeyhole,
  Play,
  Star,
  Turtle,
  Volume2,
} from "lucide-react";
import { Art } from "./Home";
import {
  chapters,
  gameStages,
  mapState,
  memoryCards,
  knownMisses,
  choicesFor,
  blankFor,
} from "./gameLogic";
import "./adventure.css";

export function Stars({ count, size = 18 }) {
  return (
    <span className="ya-stars" aria-label={count + " 星"}>
      {[1, 2, 3].map((n) => (
        <Star
          key={n}
          fill="currentColor"
          size={size}
          className={n <= count ? "ya-earned" : ""}
          aria-hidden="true"
        />
      ))}
    </span>
  );
}

function Road() {
  return (
    <>
      <svg
        className="ya-road ya-wide"
        viewBox="0 0 600 100"
        preserveAspectRatio="none"
        aria-hidden="true"
      >
        <path d="M50 75 C100 75 100 25 150 25 S200 75 250 75 300 25 350 25 400 75 450 75 500 25 550 25" />
      </svg>
      <svg
        className="ya-road ya-narrow"
        viewBox="0 0 300 200"
        preserveAspectRatio="none"
        aria-hidden="true"
      >
        <path d="M50 50 H250 C312 50 312 150 250 150 H50" />
      </svg>
    </>
  );
}

export function Adventure({ progress, start }) {
  const { best, completed, next, stars } = mapState(progress);
  const [chapter, setChapter] = useState(next?.chapter ?? chapters.length - 1);
  const section = chapters[chapter];
  const stages = gameStages.filter((stage) => stage.chapter === chapter);
  const locked = completed + 1 < stages[0].stageId;
  const target =
    stages.find((stage) => stage.stageId === next?.stageId) ||
    stages.find((stage) => best[stage.stageId - 1] < 3) ||
    stages[0];
  return (
    <div className="ya-adventure">
      <div className="ya-chapters" aria-label="地图章节">
        {chapters.map((part, i) => (
          <button
            key={part.name}
            aria-pressed={chapter === i}
            onClick={() => setChapter(i)}
          >
            <Art name={part.art} />
            <span>{part.name}</span>
            {completed < i * 6 ? (
              <LockKeyhole size={16} aria-label="待解锁" />
            ) : (
              <small>{Math.min(6, completed - i * 6)} / 6</small>
            )}
          </button>
        ))}
      </div>
      <section
        className={"ya-map ya-region-" + chapter}
        aria-label={section.name + "闯关地图"}
      >
        <div className="ya-map-top">
          <div>
            <h2>{section.name}</h2>
            <p>{section.description}</p>
          </div>
          <div className="ya-points">
            <Art name="star" />
            {stars} / {gameStages.length * 3}
          </div>
        </div>
        <div className="ya-trail">
          <Road />
          {stages.map((stage) => {
            const current = next?.stageId === stage.stageId;
            const disabled = stage.stageId > completed + 1;
            const score = best[stage.stageId - 1];
            return (
              <button
                key={stage.stageId}
                className="ya-node"
                aria-current={current ? "step" : undefined}
                disabled={disabled}
                aria-label={
                  "第 " +
                  stage.stageId +
                  " 关 " +
                  stage.title +
                  (disabled
                    ? "，待解锁"
                    : current
                      ? "，开始挑战"
                      : "，最高 " + score + " 星")
                }
                onClick={() => start(stage)}
              >
                <span className="ya-marker">
                  {disabled ? <LockKeyhole size={23} /> : stage.stageId}
                </span>
                <span className="ya-name">
                  {!disabled || <span>{stage.stageId} </span>}
                  {stage.label}
                </span>
                {score > 0 && <Stars count={score} />}
                {current && <span className="ya-here">当前关卡</span>}
              </button>
            );
          })}
        </div>
        <div className="ya-next">
          <Art name="yuzu" />
          <div>
            {locked ? (
              <>
                <h3>先完成第 {stages[0].stageId - 1} 关</h3>
                <p>完成上一章，就能进入{section.name}。</p>
              </>
            ) : (
              <>
                <h3>
                  第 {target.stageId} 关 · {target.title}
                </h3>
                <p>{target.goal}</p>
              </>
            )}
          </div>
          {locked ? (
            <button
              className="yg-main"
              onClick={() => setChapter(next.chapter)}
            >
              回到当前关
              <ChevronRight size={18} />
            </button>
          ) : (
            <button className="yg-main" onClick={() => start(target)}>
              <Play size={17} fill="currentColor" />
              {next?.stageId === target.stageId
                ? completed > 0
                  ? "继续闯关"
                  : "开始闯关"
                : "重玩挑战"}
            </button>
          )}
        </div>
      </section>
      <div className="ya-map-help">
        <b>
          {next
            ? "已通关 " + completed + " / " + gameStages.length
            : "全部通关！可以重玩收集更多星星。"}
        </b>
        <p>
          过关就得 1 星，首次答对至少一半得 2 星，全对得 3
          星。每关保留最高成绩。
        </p>
      </div>
    </div>
  );
}

export function Memory({ words, speak, sound, mark, complete }) {
  const [cards] = useState(() => memoryCards(words));
  const [done, setDone] = useState([]);
  const [up, setUp] = useState([]);
  const [preview, setPreview] = useState(false);
  const [text, setText] = useState("");
  const seen = useRef(new Set());
  function flip(card) {
    if (preview || done.includes(card.word)) return;
    // Leave mismatched cards visible until the learner is ready to continue.
    if (up.length !== 1) {
      setUp([card]);
      setText("再翻一张，找找它的搭档。");
      if (card.side === "en") speak(card.word.en);
      return;
    }
    if (card === up[0]) return;
    if (card.word !== up[0].word) {
      const pair = [up[0], card];
      knownMisses(...pair, seen.current).forEach(mark);
      pair.forEach((c) => seen.current.add(c.id));
      setUp(pair);
      sound("wrong");
      setText("这两张不是一对。记住位置，点任意未配对的牌继续。");
      return;
    }
    const next = [...done, card.word];
    setDone(next);
    setUp([]);
    speak(card.word.en);
    if (next.length === words.length) return complete();
    setText("找到啦！" + card.word.en + " · " + card.word.zh);
    sound("correct");
  }
  return (
    <>
      <h2>翻出一对中英文卡片</h2>
      <p>新牌翻错不扣分。记住位置，再翻一次找搭档。</p>
      <div className={"ya-memory ya-pairs-" + words.length}>
        {cards.map((card, i) => {
          const paired = done.includes(card.word);
          const shown = paired || up.includes(card) || preview;
          const label = card.word[card.side];
          return (
            <button
              key={card.id}
              disabled={paired || preview}
              aria-label={
                "第 " +
                (i + 1) +
                " 张，" +
                (shown ? label : "翻牌") +
                (paired ? "，已配对" : "")
              }
              aria-pressed={shown}
              className={
                paired
                  ? "matched"
                  : up.length === 2 && up.includes(card)
                    ? "missed"
                    : ""
              }
              onClick={() => flip(card)}
            >
              {shown ? (
                <span lang={card.side === "en" ? "en" : "zh-CN"}>
                  {paired && <Check size={15} />} {label}
                </span>
              ) : (
                <>
                  <span className="ya-card-back" aria-hidden="true">
                    ?
                  </span>
                  <small>{i + 1}</small>
                </>
              )}
            </button>
          );
        })}
      </div>
      <div className="ya-memo-footer">
        <b>
          已配对 {done.length} / {words.length}
        </b>
        <button
          className="yg-secondary"
          aria-pressed={preview}
          onClick={() => setPreview(!preview)}
        >
          {preview ? <EyeOff size={18} /> : <Eye size={18} />}
          {preview ? "收起提示" : "偷看一下"}
        </button>
      </div>
      <div className="yg-feedback" role="status">
        {preview ? "看好位置，收起提示再继续翻牌。" : text}
      </div>
    </>
  );
}

export function FindWord({
  word,
  mode,
  pool,
  onNext,
  speak,
  sound,
  last,
  mark,
  autoplay,
  canSpeak,
}) {
  const treasure = mode.id === "treasure";
  const [choices] = useState(() => choicesFor(word, pool, mode.choices || 3));
  const [hint, reveal] = useState(false);
  const [missed, setMissed] = useState([]);
  const [won, setWon] = useState(false);
  const [text, setText] = useState("");
  const blank = treasure ? null : blankFor(word);
  const prompt = treasure ? word.en : word.example;
  useEffect(() => {
    if (treasure && autoplay && (android || window.speechSynthesis))
      speak(word.en);
  }, [word]);
  function answer(choice) {
    if (won || missed.includes(choice)) return;
    if (choice !== word) {
      setMissed([...missed, choice]);
      setText(choice.en + " 是“" + choice.zh + "”，试试其他选项。");
      sound("wrong");
      mark(word);
      return;
    }
    setWon(true);
    setText(
      treasure
        ? "找到宝藏啦！" + word.en + " · " + word.zh
        : "线索吻合！" + word.en + " · " + word.zh,
    );
    sound("correct");
    speak(prompt);
  }
  return (
    <>
      {treasure ? (
        <>
          <h2>宝箱里藏着哪个意思？</h2>
          <p>
            {canSpeak
              ? "听英文选中文。听不清时可以看文字。"
              : "已切换文字模式。读英文，选出对应的中文。"}
          </p>
          {canSpeak && (
            <div className="ya-word-clue">
              <button className="yg-secondary" onClick={() => speak(prompt)}>
                <Volume2 size={18} />
                听单词
              </button>
              <button
                className="yg-secondary"
                onClick={() => speak(prompt, true)}
              >
                <Turtle size={18} />
                慢速
              </button>
              <button
                className="yg-secondary"
                onClick={() => reveal(!hint)}
                disabled={won}
              >
                <Eye size={18} />
                {hint && !won ? "隐藏文字" : "看文字"}
              </button>
            </div>
          )}
          {(!canSpeak || hint || won) && (
            <strong className="ya-script" lang="en">
              {word.en} {word.ipa}
            </strong>
          )}
        </>
      ) : (
        <>
          <h2>哪一个词或短语不见了？</h2>
          <p>对照中文，找出最合适的选项。</p>
          <div className="ya-missing">
            <strong lang="en">
              {blank.before}
              <em>{won ? blank.answer : "____"}</em>
              {blank.after}
            </strong>
            <p>{word.translation}</p>
          </div>
          <div className="ya-word-clue">
            {canSpeak && (
              <button
                className="yg-secondary"
                onClick={() => speak(prompt, true)}
              >
                <Volume2 size={18} />
                听原句
              </button>
            )}
            {!won && (
              <button className="yg-secondary" onClick={() => reveal(!hint)}>
                <Lightbulb size={18} />
                {hint ? "收起提示" : "提示"}
              </button>
            )}
          </div>
          {hint && !won && (
            <p>
              这个词的意思是“{word.zh}”，以 {word.en[0]} 开头。
            </p>
          )}
        </>
      )}
      <div
        className={
          "ya-choices " +
          (treasure ? "ya-chests" : "ya-fill") +
          " ya-count-" +
          choices.length
        }
      >
        {choices.map((choice, i) => {
          const correct = won && choice === word;
          const wrong = missed.includes(choice);
          return (
            <button
              className={correct ? "matched" : wrong ? "missed" : ""}
              key={choice.en}
              disabled={won || wrong}
              onClick={() => answer(choice)}
            >
              {treasure ? (
                <span aria-hidden="true">
                  {correct ? "💎" : wrong ? "🫧" : "🎁"}
                </span>
              ) : (
                <b>{String.fromCharCode(65 + i)}</b>
              )}
              <span lang={treasure ? "zh-CN" : "en"}>
                {treasure ? choice.zh : choice.en}
              </span>
              {correct && <Check size={18} />}
            </button>
          );
        })}
      </div>
      <div className="yg-feedback" role="status">
        {text}
      </div>
      {won && (
        <button className="yg-main" onClick={onNext}>
          {last ? "查看成绩" : "下一题"}
        </button>
      )}
    </>
  );
}
