import React, { useEffect, useMemo, useRef, useState } from "react";
import {
  ArrowLeft,
  ArrowRight,
  Check,
  ChevronLeft,
  Heart,
  Lightbulb,
  RotateCcw,
  Star,
  Turtle,
  Volume2,
  X,
} from "lucide-react";
import "./lesson.css";

const phases = ["认识新词", "记忆挑战", "情景对话", "随堂小测"];

function stepsFor({ words, dialogue, quiz }) {
  const result = words.map((word, i) => ({ phase: 0, word, i }));
  words.forEach((word, i) => {
    const reverse = i % 2;
    const name = reverse ? "en" : "zh";
    const others = words.filter((w) => w[name] !== word[name]);
    const options = Array.from(
      new Set([
        others[(i + 1) % others.length][name],
        others[(i + 3) % others.length][name],
      ]),
    );
    const answer = (i * 2 + 1) % (options.length + 1);
    options.splice(answer, 0, word[name]);
    result.push({
      phase: 1,
      word,
      i,
      reverse,
      options,
      answer,
      q: reverse ? word.zh : word.en,
      why: word.example + "  " + word.translation,
    });
  });
  for (let i = 0; i < dialogue.length; i += 2) {
    result.push({ phase: 2, i: i / 2, lines: dialogue.slice(i, i + 2) });
  }
  return result.concat(quiz.map((q, i) => ({ ...q, phase: 3, i })));
}

function SoundButtons({ speak, text }) {
  return (
    <div className="yl-audio">
      <button
        type="button"
        aria-label={"听发音 " + text}
        onClick={() => speak(text)}
      >
        <Volume2 />
        听发音
      </button>
      <button
        type="button"
        aria-label={"慢速 " + text}
        onClick={() => speak(text, true)}
      >
        <Turtle />
        慢速
      </button>
    </div>
  );
}

function Word({ word, speak, toggleFav, isFav }) {
  const saved = isFav(word);
  return (
    <div className="yl-word">
      <button
        className="yl-save"
        aria-pressed={saved}
        onClick={() => toggleFav(word)}
      >
        <Heart fill={saved ? "currentColor" : "none"} />
        {saved ? "已收藏" : "收藏"}
      </button>
      <h2 lang="en">{word.en}</h2>
      <div className="yl-ipa">{word.ipa}</div>
      <strong>{word.zh}</strong>
      <SoundButtons speak={speak} text={word.en} />
      <div className="yl-example">
        <button
          aria-label={"播放例句 " + word.example}
          onClick={() => speak(word.example)}
        >
          <Volume2 />
          <span lang="en">{word.example}</span>
        </button>
        <p>{word.translation}</p>
      </div>
    </div>
  );
}

function Dialogue({ step, speak, reveal, setReveal }) {
  return (
    <div className="yl-talk">
      <h2>听一听，接着说</h2>
      {step.lines.map(({ en, zh }, i) => (
        <div key={i} className={"yl-turn yl-turn-" + i}>
          <b>{i ? "你" : "柚"}</b>
          <div>
            {(!i || reveal) && <strong lang="en">{en}</strong>}
            <p>{zh}</p>
            {i && !reveal ? (
              <button className="yl-reveal" onClick={() => setReveal(true)}>
                看看英文怎么说
              </button>
            ) : (
              <SoundButtons text={en} speak={speak} />
            )}
          </div>
        </div>
      ))}
      <small>
        {reveal
          ? "试着模仿语气，再说一遍吧。"
          : "轮到你啦！看中文试着开口，不需要录音。"}
      </small>
    </div>
  );
}

function Question({ lesson, step, answers, choose, speak }) {
  const [help, setHelp] = useState(false);
  const { word, options, answer, q, reverse, why } = step;
  const solved = answers.includes(answer);
  return (
    <div className="yl-question">
      {word && <p>{reverse ? "选出对应的英文" : "这个单词是什么意思？"}</p>}
      <h2>{q}</h2>
      {word && !reverse && <SoundButtons text={word.en} speak={speak} />}
      <div className="yl-options">
        {options.map((option, idx) => {
          const picked = answers.includes(idx);
          const correct = picked && idx === answer;
          return (
            <button
              key={idx}
              onClick={() => choose(idx)}
              disabled={solved || picked}
              className={picked ? (correct ? "yl-ok" : "yl-oops") : ""}
            >
              <b>{String.fromCharCode(65 + idx)}</b>
              <span>{option}</span>
              {correct ? <Check /> : picked && <X />}
            </button>
          );
        })}
      </div>
      <div aria-live="polite">
        {solved ? (
          <div className="yl-feedback">
            <strong>
              {answers.length === 1 ? "答对啦！" : "这次答对了！"}
            </strong>
            <p>{why}</p>
            {word && (
              <button onClick={() => speak(word.example)}>
                <Volume2 /> 听例句
              </button>
            )}
          </div>
        ) : (
          <>
            {!!answers.length && (
              <p className="yl-again">再试一次，还可以看看提示。</p>
            )}
            <button
              className="yl-help"
              aria-expanded={help}
              onClick={() => setHelp(!help)}
            >
              <Lightbulb />
              {help ? "收起提示" : "给我提示"}
            </button>
            {help && (
              <div className="yl-tip">
                {word ? word.example + "  " + word.translation : lesson.tip}
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
}

// Only the current position and choice indices are needed for a resumed lesson.
function saveRun(key, value) {
  try {
    if (value) localStorage.setItem(key, JSON.stringify(value));
    else localStorage.removeItem(key);
  } catch {
    /* Works as a single session when browser storage is unavailable. */
  }
}
function resume(key, index) {
  try {
    const cached = JSON.parse(localStorage.getItem(key));
    if (index > 0 && cached?.index === index) return cached.answers || {};
  } catch {
    /* Start without a saved score. */
  }
  return {};
}

export default function Lesson(props) {
  return <Player key={props.lesson.id + "-" + props.profileId} {...props} />;
}
function Player({
  lesson,
  profileId,
  autoplay = false,
  speak,
  sound,
  toggleFav,
  isFav,
  initialStep = 0,
  onStep,
  finish,
  onExit,
}) {
  const runKey = "yuzu:lesson:" + (profileId || "local") + ":" + lesson.id;
  const steps = useMemo(() => stepsFor(lesson), [lesson]);
  const [index, setIndex] = useState(
    Number.isInteger(initialStep) &&
      initialStep >= 0 &&
      initialStep < steps.length
      ? initialStep
      : 0,
  );
  const [answers, setAnswers] = useState(() => resume(runKey, index));
  const [reveal, setReveal] = useState(false);
  const [ended, setEnded] = useState(false);
  const guard = useRef(false);
  const screen = useRef(null);
  const step = steps[index];
  const current = answers[index] || [];
  const done = step.options
    ? current.includes(step.answer)
    : step.phase !== 2 || reveal;
  const last = index + 1 === steps.length;
  const scored = steps.filter((s, i) => s.options && answers[i]?.length);
  const missed = scored.filter(
    (s) => answers[steps.indexOf(s)][0] !== s.answer,
  );
  const right = scored.length - missed.length;
  useEffect(() => {
    screen.current?.focus({ preventScroll: true });
    if (screen.current?.getBoundingClientRect().top < 0) window.scrollTo(0, 0);
  }, [index, ended]);
  const play = useRef(speak);
  play.current = speak;
  useEffect(() => {
    if (!autoplay || ended) return;
    const text =
      step.phase === 0
        ? step.word.en
        : step.phase === 2
          ? step.lines[reveal ? 1 : 0]?.en
          : null;
    if (!text) return;
    const timer = setTimeout(() => play.current(text), 180);
    return () => clearTimeout(timer);
  }, [autoplay, step, reveal, ended]);
  function choose(idx) {
    if (done || current.includes(idx)) return;
    const next = { ...answers, [index]: [...current, idx] };
    setAnswers(next);
    saveRun(runKey, { index, answers: next });
    sound(idx === step.answer ? "correct" : "wrong");
  }
  function go(to) {
    window.speechSynthesis?.cancel();
    if (to === steps.length) {
      if (guard.current) return;
      guard.current = true;
      saveRun(runKey, null);
      setEnded(true);
      sound("win");
      finish({
        right,
        total: scored.length,
        wrong: missed.map((s) => s.word).filter(Boolean),
        words: lesson.words,
        stars: 10,
      });
      return;
    }
    saveRun(runKey, { index: to, answers });
    setReveal(false);
    setIndex(to);
    onStep(to);
  }
  function replay() {
    guard.current = false;
    setEnded(false);
    setAnswers({});
    setIndex(0);
    setReveal(false);
    onStep(0);
  }
  function leave(to) {
    window.speechSynthesis?.cancel();
    onExit(to);
  }
  const inPhase = steps.filter((s) => s.phase === step.phase);
  return (
    <section
      className="y-lesson"
      aria-label={lesson.title}
      tabIndex={-1}
      ref={screen}
    >
      {ended ? (
        <div className="yl-body yl-result">
          <img
            src={window.yuzuImages?.["./art/yuzu.webp"] || "./art/yuzu.webp"}
            alt=""
          />
          <h1>完成「{lesson.title}」</h1>
          <div className="yl-prize">
            <Star fill="currentColor" /> +10 颗星星
          </div>
          <p>
            学了 {lesson.words.length} 个词，首次答对 {right} / {scored.length}{" "}
            题
          </p>
          {!!missed.length && (
            <div className="yl-review">
              <strong>再看一遍就更熟了</strong>
              {missed.map((s, i) => (
                <div key={i}>
                  {s.word ? (
                    <button onClick={() => speak(s.word.en)}>
                      <Volume2 />
                      {s.word.en} · {s.word.zh}
                    </button>
                  ) : (
                    <p>
                      {s.q}　<strong>{s.options[s.answer]}</strong>
                    </p>
                  )}
                  <p>{s.why}</p>
                </div>
              ))}
            </div>
          )}
          <div className="yl-actions">
            <button onClick={() => leave()}>回到首页</button>
            <button onClick={replay}>
              <RotateCcw />
              再学一次
            </button>
            <button className="yl-main" onClick={() => leave("next")}>
              下一课
              <ArrowRight />
            </button>
          </div>
        </div>
      ) : (
        <>
          <div className="yl-head">
            <button aria-label="退出课程" onClick={() => leave()}>
              <ArrowLeft />
            </button>
            <h1>
              {lesson.icon} {lesson.title}
            </h1>
            <span>
              {index + 1} / {steps.length}
            </span>
          </div>
          <div
            className="yl-meter"
            role="progressbar"
            aria-label="课程步骤"
            aria-valuenow={index + 1}
            aria-valuemin={0}
            aria-valuemax={steps.length}
          >
            {phases.map((name, i) => (
              <div className={i <= step.phase ? "yl-lit" : ""} key={name}>
                <div>
                  <i
                    style={{
                      width:
                        (step.phase > i
                          ? 100
                          : step.phase < i
                            ? 0
                            : ((step.i + 1) / inPhase.length) * 100) + "%",
                    }}
                  />
                </div>
                {name}
              </div>
            ))}
          </div>
          <div className="yl-body">
            <div key={index} className="yl-slide">
              <div className="yl-counter" aria-live="polite">
                {phases[step.phase]} · {step.i + 1} / {inPhase.length}
              </div>
              {step.phase === 0 ? (
                <Word
                  word={step.word}
                  speak={speak}
                  toggleFav={toggleFav}
                  isFav={isFav}
                />
              ) : step.phase === 2 ? (
                <Dialogue
                  step={step}
                  speak={speak}
                  reveal={reveal}
                  setReveal={setReveal}
                />
              ) : (
                <Question
                  step={step}
                  lesson={lesson}
                  speak={speak}
                  answers={current}
                  choose={choose}
                />
              )}
            </div>
            <div className="yl-controls">
              <button onClick={() => go(index - 1)} disabled={!index}>
                <ChevronLeft />
                上一步
              </button>
              <button
                className="yl-main"
                onClick={() => go(index + 1)}
                disabled={!done}
              >
                {last
                  ? "完成课程"
                  : steps[index + 1].phase !== step.phase
                    ? phases[step.phase + 1]
                    : step.phase === 0
                      ? "下一个词"
                      : "继续"}
                <ArrowRight />
              </button>
            </div>
          </div>
        </>
      )}
    </section>
  );
}
