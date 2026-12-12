import React, { useState } from "react";
import {
  Pencil,
  Check,
  Play,
  RefreshCw,
  Volume2,
  ChevronRight,
  ArrowRight,
  ChevronDown,
  Settings,
  Home as House,
  BookOpen,
  Gamepad2,
  LibraryBig,
} from "lucide-react";
import {
  dayKey,
  offsetDay,
  active,
  emptyDay,
  streak,
  quotes,
  paths,
  ageLabel,
  levels,
} from "./model";

export function Art({ name, ...props }) {
  return (
    <img
      alt=""
      draggable="false"
      src={
        window.yuzuImages?.["./art/" + name + ".webp"] ||
        "./art/" + name + ".webp"
      }
      {...props}
    />
  );
}
const nav = [
  ["home", "学习首页", House],
  ["courses", "全部课程", BookOpen],
  ["games", "趣味乐园", Gamepad2],
  ["library", "我的词库", LibraryBig],
];
export function Header({ profile: p, go, page, open }) {
  const current =
    page === "lesson" || page === "reading"
      ? "courses"
      : page === "review"
        ? "library"
        : page;
  return (
    <header className="header">
      <div className="shell header-in">
        <button className="brand" onClick={() => go("home")}>
          <Art name="yuzu" />
          柚子英语
        </button>
        <nav aria-label="主导航">
          {nav.map(([id, name, Icon]) => (
            <button
              onClick={() => go(id)}
              aria-current={current === id ? "page" : undefined}
              key={id}
            >
              <Icon />
              {name}
            </button>
          ))}
        </nav>
        <div className="account">
          <button
            className="icon-y"
            aria-label="学习设置"
            onClick={() => open("settings")}
          >
            <Settings />
          </button>
          <span className="sep" />
          <button
            className="user-btn"
            onClick={() => open("user")}
            aria-label={"学习档案，" + p.name}
          >
            <span className="face">
              {p.path < 0 ? <Art name="yuzu" /> : paths[p.path]?.face}
            </span>
            <b>{p.name}</b>
            <ChevronDown strokeWidth={3} />
          </button>
        </div>
      </div>
    </header>
  );
}
const modes = [
  ["cards", "单词记忆", "轻松记单词"],
  ["listen", "听力训练", "听懂每一句"],
  ["speak", "口语跟读", "大胆开口说"],
  ["games", "趣味游戏", "闯关摘星星"],
];
export function Goal({ profile: p, open }) {
  const today = dayKey(),
    d = p.history[today] || emptyDay();
  const mon = (new Date().getDay() + 6) % 7,
    minutes = Math.floor(d.seconds / 60);
  const percent = Math.min(1, d.seconds / (p.goal * 60));
  return (
    <section className="goal y-card">
      <div className="y-heading">
        <h2>今日目标</h2>
        <button
          className="icon-y"
          aria-label="修改每日目标"
          onClick={() => open("goal")}
        >
          <Pencil />
        </button>
      </div>
      <button
        className="stats"
        onClick={() => open("stats")}
        aria-label={
          "学习记录，今天已学 " +
          minutes +
          " 分钟，每日目标 " +
          p.goal +
          " 分钟"
        }
      >
        <div
          className="goal-ring"
          style={{ "--progress": percent * 360 + "deg" }}
        >
          <strong>
            {minutes}/{p.goal}
          </strong>
          <span>分钟</span>
        </div>
        <div className="stat-stack">
          <div>
            <Art name="flame" />
            <div>
              连续学习
              <strong>
                {streak(p)} <small>天</small>
              </strong>
            </div>
          </div>
          <div>
            <Art name="star" />
            <div>
              累计星星<strong>{p.stars}</strong>
            </div>
          </div>
        </div>
      </button>
      <div className="week">
        {[..."一二三四五六日"].map((day, i) => {
          const date = offsetDay(i - mon),
            ok = active(p.history[date]);
          return (
            <span
              key={day}
              className={(mon === i ? "now " : "") + (ok ? "reached" : "")}
              aria-label={date + (ok ? " 已学习" : " 未打卡")}
              title={date + (ok ? " 已学习" : " 未打卡")}
            >
              {day}
              <i>
                {ok ? (
                  <Check strokeWidth={3.5} />
                ) : mon === i ? (
                  <b />
                ) : (
                  <Check strokeWidth={3.2} />
                )}
              </i>
            </span>
          );
        })}
      </div>
    </section>
  );
}
export default function Home({
  profile: p,
  go,
  open,
  start,
  current,
  plan,
  practice,
  speak,
  due,
}) {
  const today = dayKey(),
    d = p.history[today] || emptyDay();
  const index =
    Math.max(
      0,
      Math.floor((Date.parse(today) - Date.parse(p.created)) / 86400000),
    ) % quotes.length;
  const [num, setNum] = useState(index);
  const [sentence, zh] = quotes[num];
  const tasks = [
    ["book", "完成一节课程", "去学习", () => start(current), d.lessons > 0],
    ["cards", "练习 5 个单词", "去练习", () => practice("cards"), d.words >= 5],
    [
      "listen",
      "完成一次听力训练",
      "去练习",
      () => practice("listen"),
      d.listens > 0,
    ],
  ];
  const order =
    plan.filter((c) => c.level === current.level).indexOf(current) + 1;
  const done = plan.every((c) => p.completed.includes(c.id));
  return (
    <div className="home">
      <div className="hero-row">
        <section className="hero">
          <Art name="hero" className="landscape" fetchPriority="high" />
          <div className="hero-content">
            <h1>Hello, 你好！</h1>
            <p className={current.title.length > 6 ? "long" : ""}>
              {p.age < 0 && !current.level
                ? "第 " + order + " 课"
                : "L" + (current.level + 1) + " 第 " + order + " 课"}{" "}
              <span>·</span> <b>{current.title}</b>
            </p>
            <button className="launch" onClick={() => start(current)}>
              <Play fill="currentColor" />
              {p.steps[current.id]
                ? "继续学习"
                : done
                  ? "再学一遍"
                  : "开始学习"}
            </button>
          </div>
        </section>
        <Goal {...{ profile: p, open }} />
      </div>
      <div className="practice-head">
        <h2 className="practice-title">专项练习</h2>
        <button
          className="track-link"
          onClick={() => open("path")}
          aria-label="选择年龄和英语水平"
        >
          {p.age < 0 ? "选择年龄" : ageLabel(p.age)} · {levels[p.level]}{" "}
          <ChevronDown size={17} strokeWidth={2.6} />
        </button>
      </div>
      <div className="modes">
        {modes.map(([id, name, desc]) => (
          <button
            className={"mode " + id}
            onClick={() => (id === "games" ? go(id) : practice(id))}
            key={id}
          >
            <div>
              <strong>{name}</strong>
              <span>{desc}</span>
            </div>
            <Art name={id} />
          </button>
        ))}
      </div>
      <div className="below">
        <section className="tasks y-card">
          <div className="y-heading">
            <h2>每日任务</h2>
            <span>{tasks.filter((t) => t[4]).length}/3</span>
          </div>
          {tasks.map(([image, name, action, fn, checked]) => (
            <div className="task" key={image}>
              <Art name={image} />
              <strong>{name}</strong>
              <span className="bonus">
                <Art name="star" />
                +10
              </span>
              <button
                onClick={fn}
                aria-label={checked ? "再次" + name : action + "，" + name}
                className={checked ? "checked" : ""}
              >
                {checked ? (
                  <>
                    <Check size={16} />
                    已完成
                  </>
                ) : (
                  action
                )}
              </button>
            </div>
          ))}
        </section>
        <section className="quote y-card">
          <div className="y-heading">
            <h2>每日一句</h2>
            <button onClick={() => setNum((num + 1) % quotes.length)}>
              <RefreshCw />
              换一句
            </button>
          </div>
          <div className="quote-inside">
            <div>
              <strong lang="en">
                {sentence}{" "}
                <button
                  aria-label="朗读每日一句"
                  onClick={() => speak(sentence)}
                >
                  <Volume2 size={20} fill="currentColor" />
                </button>
              </strong>
              <p>{zh}</p>
            </div>
            <Art name="sun" />
          </div>
        </section>
      </div>
      <div className="extra-links">
        <button onClick={() => go("reading")}>
          <span>📖</span>
          <div>
            <b>故事时光</b>
            <p>读双语故事，逐句听原音</p>
          </div>
          <ChevronRight />
        </button>
        <button
          onClick={() => (due.length ? practice("review", due) : go("library"))}
        >
          <span>🌱</span>
          <div>
            <b>今日复习</b>
            <p>
              {due.length ? due.length + " 个词等你巩固" : "看看学过的单词"}
            </p>
          </div>
          <ChevronRight />
        </button>
        <button onClick={() => open("stats")}>
          <span>🏅</span>
          <div>
            <b>成长足迹</b>
            <p>学习记录和成就勋章</p>
          </div>
          <ChevronRight />
        </button>
      </div>
      <button className="path-name" onClick={() => open("path")}>
        {ageLabel(p.age)} · {levels[p.level]}　调整分级{" "}
        <ChevronRight size={16} />
      </button>
    </div>
  );
}
