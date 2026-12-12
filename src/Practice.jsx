import { stopSpeech } from "./device";
import React, { useState, useRef, useEffect } from "react";
import {
  ArrowLeft,
  Star,
  Mic,
  Square,
  Volume2,
  Turtle,
  Play,
  Pause,
  RotateCw,
  ChevronRight,
  Heart,
  Check,
  BookOpen,
  Eye,
  EyeOff,
  Headphones,
  RefreshCw,
} from "lucide-react";
import { shuffle } from "./model";
import { choicesFor, hasExample } from "./gameLogic";

export function Voice({ text, speak, compact = false }) {
  return (
    <div className="voice-row">
      <button
        aria-label="播放发音"
        className="voice"
        onClick={() => speak(text)}
      >
        <Volume2 />
        {!compact && "听原音"}
      </button>
      <button
        aria-label="慢速播放"
        className="voice"
        onClick={() => speak(text, true)}
      >
        <Turtle />
        {!compact && "慢速"}
      </button>
    </div>
  );
}
export function Fav({ w, isFav, toggleFav }) {
  const liked = isFav(w);
  return (
    <button
      aria-label={liked ? "取消收藏" : "收藏单词"}
      aria-pressed={liked}
      className={"save-word " + (liked ? "liked" : "")}
      onClick={() => toggleFav(w)}
    >
      <Heart fill={liked ? "currentColor" : "none"} />
    </button>
  );
}
function Recorder({ notice }) {
  const holder = useRef(null),
    sample = useRef(null),
    alive = useRef(true);
  const [audio, setAudio] = useState(""),
    [recording, setRecording] = useState(false),
    [waiting, setWaiting] = useState(false),
    [error, setError] = useState(""),
    [seconds, setSeconds] = useState(0);
  function stop() {
    const r = holder.current;
    if (r && r.state !== "inactive") r.stop();
    r?.stream.getTracks().forEach((t) => t.stop());
    holder.current = null;
  }
  useEffect(
    () => () => {
      alive.current = false;
      stop();
    },
    [],
  );
  useEffect(
    () => () => {
      if (audio) URL.revokeObjectURL(audio);
    },
    [audio],
  );
  useEffect(() => {
    if (!recording) return;
    const then = Date.now();
    const id = setInterval(() => {
      const n = Math.floor((Date.now() - then) / 1000);
      setSeconds(n);
      if (n >= 20) stop();
    }, 250);
    const hide = () => {
      if (document.hidden) stop();
    };
    window.addEventListener("yuzu:pause", stop);
    document.addEventListener("visibilitychange", hide);
    return () => {
      clearInterval(id);
      window.removeEventListener("yuzu:pause", stop);
      document.removeEventListener("visibilitychange", hide);
    };
  }, [recording]);
  async function begin() {
    if (!navigator.mediaDevices?.getUserMedia || !window.MediaRecorder) {
      setError("这个浏览器暂时不能录音，你可以听原音后直接跟读。");
      return;
    }
    let stream;
    setError("");
    setWaiting(true);
    try {
      stopSpeech();
      sample.current?.pause();
      stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      if (!alive.current || document.hidden) {
        stream.getTracks().forEach((t) => t.stop());
        return;
      }
      const r = new MediaRecorder(stream),
        parts = [];
      holder.current = r;
      r.ondataavailable = (e) => {
        if (e.data.size) parts.push(e.data);
      };
      r.onerror = () => {
        stop();
        if (alive.current) setError("录音中断，请重试或直接跟读。");
      };
      r.onstop = () => {
        stream.getTracks().forEach((t) => t.stop());
        if (!alive.current) return;
        setRecording(false);
        if (parts.length)
          setAudio(URL.createObjectURL(new Blob(parts, { type: r.mimeType })));
        else setError("没录到声音，请再试一次。");
      };
      r.start();
      setSeconds(0);
      setRecording(true);
    } catch {
      stream?.getTracks().forEach((t) => t.stop());
      if (alive.current)
        setError("未能使用麦克风。请检查浏览器权限，或听完原音直接跟读。");
    } finally {
      if (alive.current) setWaiting(false);
    }
  }
  return (
    <div className="recorder">
      <button
        disabled={waiting}
        onClick={recording ? stop : begin}
        className="y-btn pink"
      >
        {recording ? (
          <>
            <Square size={17} fill="currentColor" />
            停止录音 {seconds}s
          </>
        ) : (
          <>
            <Mic />
            {waiting ? "等待麦克风权限…" : audio ? "重新录音" : "录下我的声音"}
          </>
        )}
      </button>
      {audio && !recording && (
        <div className="playback">
          <b>我的录音</b>
          <audio
            controls
            controlsList="nodownload"
            onPlay={() => stopSpeech()}
            src={audio}
            ref={sample}
          />
        </div>
      )}
      <p className="tip" role="status">
        {error ||
          (audio
            ? "和原音对比，留意重音和停顿。进入下一题后录音会清除。"
            : "每次最多 20 秒，仅在本机回放。也可以不录音，直接跟读。")}
      </p>
    </div>
  );
}
const names = {
  cards: "单词记忆",
  review: "复习巩固",
  speak: "口语跟读",
  listen: "听力训练",
};
export default function Practice({
  kind,
  pool,
  custom,
  speak,
  sound,
  finish,
  onExit,
  isFav,
  toggleFav,
  autoplay,
  notice,
}) {
  const listening = kind === "listen",
    speaking = kind === "speak",
    cards = !listening && !speaking;
  const [deck] = useState(() => {
    const list = custom?.length
      ? (kind === "review" ? custom : shuffle(custom)).slice(0, 10)
      : shuffle(pool).slice(0, speaking ? 3 : 5);
    const options = listening && custom?.length ? [...list, ...pool] : pool;
    return list.map((w) => ({
      w,
      options: listening ? choicesFor(w, options, 3, hasExample(w)) : [],
    }));
  });
  const [index, setIndex] = useState(0),
    [visible, reveal] = useState(false),
    [choice, choose] = useState(null),
    [errors, setErrors] = useState([]),
    [done, setDone] = useState(false),
    [again, setAgain] = useState(false);
  const w = deck[index].w;
  const example = hasExample(w);
  const target = cards || !example ? w.en : w.example;
  const meaning = (item) => (example ? item.translation : item.zh);
  const end = index === deck.length - 1;
  useEffect(() => {
    if (autoplay && !done) {
      const t = setTimeout(() => speak(target), 150);
      return () => clearTimeout(t);
    }
  }, [index, done]);
  function next(wrong = false) {
    if (done) return;
    const missed = wrong ? [...errors, w] : errors;
    setErrors(missed);
    if (end) {
      setDone(true);
      stopSpeech();
      sound("win");
      finish({
        right: deck.length - missed.length,
        total: deck.length,
        wrong: missed,
        words: deck.map((item) => item.w),
        stars: 10,
      });
    } else {
      setIndex(index + 1);
      reveal(false);
      choose(null);
    }
  }
  const action = end ? "完成练习" : "下一题";
  if (again)
    return (
      <Practice
        {...{
          kind,
          pool,
          speak,
          sound,
          finish,
          onExit,
          isFav,
          toggleFav,
          autoplay,
          notice,
        }}
        custom={errors.length ? errors : custom}
      />
    );
  return (
    <section className={"practice drill-" + kind}>
      <div className="section-bar">
        <button className="back" onClick={onExit}>
          <ArrowLeft size={20} />
          返回首页
        </button>
        <h1>{names[kind]}</h1>
        <b>
          {done ? deck.length : index + 1} / {deck.length}
        </b>
      </div>
      <div className="y-progress">
        <i
          style={{ width: (done ? 100 : (index * 100) / deck.length) + "%" }}
        />
      </div>
      {done ? (
        <div className="y-card round-done">
          <img
            src={window.yuzuImages?.["./art/yuzu.webp"] || "./art/yuzu.webp"}
            alt=""
          />
          <h2>本轮练习完成！</h2>
          <p>
            {cards
              ? "练习了 " + deck.length + " 个词条"
              : "完成了 " + deck.length + " 道题"}
            {errors.length ? "，" + errors.length + " 个已放入复习列表" : ""}
          </p>
          <span className="reward">
            <img
              src={window.yuzuImages?.["./art/star.webp"] || "./art/star.webp"}
              alt="星星"
            />{" "}
            +10
          </span>
          <div className="btn-pair">
            <button className="y-btn muted" onClick={onExit}>
              回到首页
            </button>
            <button className="y-btn" onClick={() => setAgain(true)}>
              {errors.length ? "复习薄弱项" : "再来一轮"}
            </button>
          </div>
        </div>
      ) : (
        <div
          className="y-card drill"
          key={index}
          style={{ overflowWrap: "anywhere" }}
        >
          <div className="drill-note">
            {cards
              ? "想一想，这个词是什么意思？"
              : speaking
                ? example
                  ? "先听一听，再大声读出来"
                  : "听发音，跟读这个词"
                : example
                  ? "听一听，选出句子的意思"
                  : "听发音，选出对应的词义"}
            <Fav {...{ w, isFav, toggleFav }} />
          </div>
          {cards && (
            <>
              <h2 lang="en" className="target">
                {w.en}
              </h2>
              {w.ipa?.trim() && <div className="ipa">{w.ipa}</div>}
              <Voice text={target} speak={speak} />
              {visible ? (
                <div
                  className="example"
                  style={example ? undefined : { minHeight: "auto" }}
                >
                  <strong>{w.zh}</strong>
                  {example && (
                    <>
                      <button lang="en" onClick={() => speak(w.example)}>
                        {w.example} <Volume2 size={19} />
                      </button>
                      <p>{w.translation}</p>
                    </>
                  )}
                </div>
              ) : (
                <button className="flip" onClick={() => reveal(true)}>
                  <Eye />
                  {example ? "查看释义和例句" : "查看释义"}
                </button>
              )}
              <div className="btn-pair">
                <button
                  className="y-btn muted"
                  disabled={!visible}
                  onClick={() => next(true)}
                >
                  还要练习
                </button>
                <button
                  className="y-btn"
                  disabled={!visible}
                  onClick={() => {
                    sound("correct");
                    next();
                  }}
                >
                  <Check />
                  记住了
                </button>
              </div>
            </>
          )}
          {listening && (
            <>
              <button
                className="listening"
                onClick={() => speak(target)}
                aria-label={example ? "重听句子" : "重听单词"}
              >
                <img
                  src={
                    window.yuzuImages?.["./art/listen.webp"] ||
                    "./art/listen.webp"
                  }
                  alt=""
                />
                <span>
                  <Volume2 />
                  点击重听
                </span>
              </button>
              <div className="voice-row">
                <button className="voice" onClick={() => speak(target, true)}>
                  <Turtle />
                  慢速
                </button>
                {!choice && (
                  <button className="voice" onClick={() => reveal(!visible)}>
                    {visible ? <EyeOff /> : <Eye />}
                    {visible ? "隐藏原文" : "查看原文"}
                  </button>
                )}
              </div>
              {(visible || choice) && (
                <h3 className="hint-en" lang="en">
                  {target}
                </h3>
              )}
              <div className="options">
                {deck[index].options.map((item, i) => (
                  <button
                    key={meaning(item)}
                    disabled={!!choice}
                    className={
                      choice
                        ? item === w
                          ? "right"
                          : choice === item
                            ? "wrong"
                            : ""
                        : ""
                    }
                    onClick={() => {
                      choose(item);
                      sound(item === w ? "correct" : "wrong");
                    }}
                  >
                    <b>{"ABC"[i]}</b>
                    {meaning(item)}
                    {choice && item === w && <Check />}
                  </button>
                ))}
              </div>
              {choice && (
                <div className="listen-answer">
                  <p role="status">
                    {choice === w ? "答对了！" : "再听一次，留意这个词。"}{" "}
                    {w.en} · {w.zh}
                  </p>
                  <button className="y-btn" onClick={() => next(choice !== w)}>
                    {action}
                    <ChevronRight />
                  </button>
                </div>
              )}
            </>
          )}
          {speaking && (
            <>
              <h2 className="sentence" lang="en">
                {target}
              </h2>
              <p>{meaning(w)}</p>
              <Voice text={target} speak={speak} />
              <Recorder notice={notice} />
              <div className="btn-pair">
                <button className="y-btn muted" onClick={() => next(true)}>
                  放入复习
                </button>
                <button className="y-btn" onClick={() => next()}>
                  {end ? "完成跟读" : "读完了，下一题"}
                </button>
              </div>
            </>
          )}
        </div>
      )}
    </section>
  );
}
