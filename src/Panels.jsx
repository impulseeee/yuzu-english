import { android } from "./device";
import React, { useState, useEffect, useRef } from "react";
import {
  Search,
  ChevronRight,
  BookOpen,
  Check,
  Plus,
  Trophy,
  X,
  Lightbulb,
  Settings,
} from "lucide-react";
import {
  levels,
  ages,
  ageLabel,
  levelGuides,
  changeTrack,
  paths,
  achievements,
  newProfile,
  offsetDay,
  active,
} from "./model";
import { courses } from "./content";
import { coursesFor, fits } from "./catalog";
import { Art } from "./Home";

export function CourseList({ profile: p, start, go, open, patch }) {
  const [q, setQ] = useState("");
  const keyword = q.trim().toLowerCase();
  const group = coursesFor(p.age, p.level);
  const list = keyword
    ? courses.filter((c) =>
        [c.title, c.en, ...c.words.flatMap((w) => [w.zh, w.en])].some((v) =>
          v.toLowerCase().includes(keyword),
        ),
      )
    : group;
  function choose(age, level) {
    patch((old) => changeTrack(old, age, level));
    setQ("");
  }
  return (
    <section className="browse">
      <div className="page-heading">
        <div>
          <h1>全部课程</h1>
          <p>
            已完成 {p.completed.length} / {courses.length} 课 ·
            分级同步至首页、练习和闯关
          </p>
        </div>
        <div className="tools">
          <button className="tool" onClick={() => open("level")}>
            <Lightbulb />
            测测水平
          </button>
          <button className="tool" onClick={() => go("reading")}>
            <BookOpen />
            双语故事
          </button>
        </div>
      </div>
      <div className="course-bands y-card">
        <div className="age-bands" role="group" aria-label="年龄段">
          {[{ name: "不限年龄", range: "全部主题", face: "🌏" }, ...ages].map(
            ({ name, range, face }, i) => (
              <button
                key={name}
                aria-pressed={p.age === i - 1}
                onClick={() => choose(i - 1, p.level)}
              >
                <span>{face}</span>
                <div>
                  <b>{name}</b>
                  <small>{range}</small>
                </div>
              </button>
            ),
          )}
        </div>
        <div className="level-bands" role="group" aria-label="英语水平">
          {levels.map((level, i) => (
            <button
              key={level}
              aria-pressed={p.level === i}
              onClick={() => choose(p.age, i)}
            >
              <b>L{i + 1}</b>
              {level}
            </button>
          ))}
        </div>
      </div>
      <div className="toolstrip course-strip">
        <div aria-live="polite">
          <h2>
            {keyword ? "搜索结果" : ageLabel(p.age) + " · " + levels[p.level]}{" "}
            <small>{list.length} 节课</small>
          </h2>
          <p>{keyword ? "搜索范围包括所有年龄和水平" : levelGuides[p.level]}</p>
        </div>
        <SearchBox value={q} set={setQ} placeholder="搜索全部课程或单词" />
      </div>
      <div className="course-grid">
        {list.map((c) => {
          const step = p.steps[c.id],
            done = p.completed.includes(c.id);
          return (
            <button
              className={"y-card course c-" + c.level}
              key={c.id}
              onClick={() =>
                start(
                  c,
                  keyword && c.age >= 0
                    ? c.age
                    : keyword && !fits(c, p.age, c.level)
                      ? -1
                      : p.age,
                )
              }
            >
              <div>
                <span className="course-icon">{c.icon}</span>
                <span className="tag">
                  L{c.level + 1} · {c.age < 0 ? "通用" : ages[c.age].name}
                </span>
              </div>
              <h3>{c.title}</h3>
              <p lang="en">{c.en}</p>
              <div className="course-foot">
                <small>{c.words.length} 个词条 · 2 组对话</small>
                <b>
                  {step
                    ? "继续 " + (step + 1) + "/16"
                    : done
                      ? "再学一次"
                      : "开始学习"}
                  <ChevronRight size={19} />
                </b>
              </div>
              <div className="y-progress">
                <i
                  style={{
                    width: (step ? (step / 16) * 100 : done ? 100 : 0) + "%",
                  }}
                />
              </div>
            </button>
          );
        })}
      </div>
      {!list.length && (
        <Empty
          text="没找到这节课，试试输入更短的词吧。"
          click={() => setQ("")}
          label="清除搜索"
        />
      )}
    </section>
  );
}
function SearchBox({ value, set, placeholder }) {
  return (
    <label className="search-box">
      <Search size={20} />
      <input
        aria-label={placeholder}
        placeholder={placeholder}
        type="search"
        value={value}
        onChange={(e) => set(e.target.value)}
      />
    </label>
  );
}
function Empty({ text, click, label }) {
  return (
    <div className="empty y-card">
      <Art name="yuzu" />
      <p>{text}</p>
      <button className="y-btn" onClick={click}>
        {label}
      </button>
    </div>
  );
}
function Choices({ items, value, select, className = "" }) {
  return (
    <div className={"chips " + className}>
      {items.map(([key, val]) => (
        <button
          key={key}
          aria-pressed={key === value}
          onClick={() => select(key)}
        >
          {val}
        </button>
      ))}
    </div>
  );
}
function PathPicker({ index, set }) {
  return (
    <div className="path-picker">
      {ages.map((option, i) => (
        <button key={i} onClick={() => set(i)} aria-pressed={i === index}>
          <span>{option.face}</span>
          <div>
            <b>{option.name}</b>
            <small>{option.range}</small>
          </div>
        </button>
      ))}
      <button
        className="no-age"
        aria-pressed={index === -1}
        onClick={() => set(-1)}
      >
        不限年龄
      </button>
    </div>
  );
}
function Stats({ p }) {
  const days = Object.values(p.history),
    earned = achievements.filter((a) => a[3](p));
  return (
    <>
      <div className="figures">
        {[
          [p.stars, "累计星星"],
          [days.filter(active).length, "学习天数"],
          [p.completed.length, "完成课程"],
          [Object.keys(p.learned).length, "学习词条"],
        ].map(([num, name]) => (
          <div key={name}>
            <strong>{num}</strong>
            <small>{name}</small>
          </div>
        ))}
      </div>
      <h3>近 7 天学习时长</h3>
      <div className="chart">
        {Array.from({ length: 7 }, (_, i) => {
          const day = offsetDay(i - 6),
            m = Math.floor((p.history[day]?.seconds || 0) / 60);
          return (
            <div key={day}>
              <small>{m} 分</small>
              <span>
                <i
                  style={{ height: Math.min(100, (m * 100) / p.goal) + "%" }}
                />
              </span>
              <small>{i === 6 ? "今天" : day.slice(5).replace("-", "/")}</small>
            </div>
          );
        })}
      </div>
      <h3>
        成就勋章　{earned.length}/{achievements.length}
      </h3>
      <div className="badges">
        {achievements.map(([title, rule, emoji, check]) => (
          <div key={title} className={check(p) ? "earned" : ""}>
            <span>{emoji}</span>
            <div>
              <b>{title}</b>
              <small>
                {check(p) ? "已解锁 · " : ""}
                {rule}
              </small>
            </div>
          </div>
        ))}
      </div>
      <p className="tip">
        完成一轮练习或累计学习 1
        分钟即可打卡。计时仅在练习、游戏和课程页面进行，长时间不操作会暂停。
      </p>
    </>
  );
}
const checkup = [
  ["Hello! 是什么意思？", ["再见", "你好", "谢谢"], 1],
  ["“黄色”怎么说？", ["yellow", "apple", "green"], 0],
  [
    "向朋友借笔时可以说…",
    ["I sell a pen.", "You are a pen.", "Can I borrow your pen?"],
    2,
  ],
  ["It’s a quarter past eight. 现在几点？", ["7:45", "8:15", "8:45"], 1],
  [
    "你想买往返票，应该选…",
    ["a round-trip ticket", "a one-way ticket", "a boarding gate"],
    0,
  ],
  [
    "How often do you exercise?",
    ["At the park.", "Twice a week.", "On foot."],
    1,
  ],
  ["She’s lived here ___ 2020.", ["for", "until", "since"], 2],
  [
    "Could we put the meeting off? 对方想…",
    ["推迟会议", "立即开会", "主持会议"],
    0,
  ],
  [
    "Had we left earlier, we might have caught the bus. 哪项最符合原意？",
    ["我们还没出发", "我们出发晚了，没赶上车", "我们提早出发，赶上了车"],
    1,
  ],
  [
    "The proposal has merit, but I’d hesitate to endorse it just yet. 说话人的态度是…",
    ["全力支持", "毫无可取之处", "肯定优点，但暂时保留意见"],
    2,
  ],
];
function LevelTest({ apply }) {
  const [i, next] = useState(0),
    [score, set] = useState(0),
    [choice, pick] = useState(-1);
  if (i === checkup.length) {
    const recommendation =
      score < 3 ? 0 : score < 5 ? 1 : score < 7 ? 2 : score < 9 ? 3 : 4;
    return (
      <div className="test-result">
        <Art name="yuzu" />
        <p>
          答对 {score} / {checkup.length} 题
        </p>
        <h3>推荐从「{levels[recommendation]}」开始</h3>
        <p>这是选课参考，所有课程随时都能学。</p>
        <button className="y-btn" onClick={() => apply(recommendation)}>
          使用这个难度
        </button>
      </div>
    );
  }
  const [q, choices, ok] = checkup[i];
  return (
    <>
      <p>
        选课小测 · 第 {i + 1} / {checkup.length} 题
      </p>
      <h3>{q}</h3>
      <div className="options">
        {choices.map((a, k) => (
          <button
            key={k}
            disabled={choice !== -1}
            className={
              choice === -1
                ? ""
                : k === ok
                  ? "right"
                  : choice === k
                    ? "wrong"
                    : ""
            }
            onClick={() => {
              pick(k);
              if (k === ok) set(score + 1);
            }}
          >
            {a}
          </button>
        ))}
      </div>
      {choice !== -1 ? (
        <button
          className="y-btn wide"
          onClick={() => {
            next(i + 1);
            pick(-1);
          }}
        >
          {i === checkup.length - 1 ? "查看推荐" : "下一题"}
        </button>
      ) : (
        <button className="show-more" onClick={() => pick(3)}>
          暂时不会
        </button>
      )}
    </>
  );
}
export function Modal({
  modal,
  page,
  open,
  profile: p,
  people,
  patch,
  activate,
  go,
  speak,
  notice,
  install,
}) {
  const ref = useRef(null),
    [name, setName] = useState(modal === "new" ? "" : p.name),
    [draft, setDraft] = useState(() =>
      modal === "new" ? newProfile() : { ...p },
    ),
    [problem, error] = useState("");
  const close = () => open("");
  useEffect(() => {
    const d = ref.current;
    d.showModal();
    return () => d.close();
  }, []);
  function edit(changes) {
    setDraft((d) => ({ ...d, ...changes }));
  }
  function pickPath(i) {
    const preset = ages[i] || { goal: 10, speed: 0.85 };
    edit({
      age: i,
      path: i,
      ...(modal === "new"
        ? { goal: preset.goal, speed: preset.speed, large: !!preset.large }
        : {}),
    });
  }
  const names = {
    path: "选择年龄和英语水平",
    goal: "每日学习目标",
    settings: "学习设置",
    stats: "成长足迹",
    user: "学习档案",
    new: "添加学习者",
    level: "测测我的水平",
    install: android ? "关于柚子英语" : "安装到设备",
  };
  function submit() {
    if (modal === "goal") {
      patch({ goal: draft.goal });
      close();
      return;
    }
    if (modal === "path") {
      patch((old) => changeTrack(old, draft.age, draft.level));
      close();
      return;
    }
    if (!name.trim()) {
      error("给自己起一个昵称吧。");
      return;
    }
    if (
      people.some(
        (person) =>
          person.name === name.trim() &&
          (modal === "new" || person.id !== p.id),
      )
    ) {
      error("这个昵称已经在使用了，请换一个。");
      return;
    }
    if (modal === "new") {
      activate({ ...draft, name: name.trim() }, true);
      return;
    }
    const { path, age, level, goal, large, speed, sfx, autoplay } = draft;
    const changed = level !== p.level || age !== p.age;
    patch({
      name: name.trim(),
      path,
      age,
      level,
      goal,
      large,
      speed,
      sfx,
      autoplay,
      ...(changed ? { current: null } : {}),
    });
    close();
    if (changed && !["home", "courses", "games", "library"].includes(page))
      go("home");
  }
  return (
    <dialog
      ref={ref}
      className="modal"
      aria-labelledby="modal-title"
      onCancel={close}
      onClick={(e) => {
        if (e.target === ref.current) close();
      }}
    >
      <div className="modal-content">
        <div className="y-heading">
          <h2 id="modal-title">{names[modal]}</h2>
          <button className="icon-y" aria-label="关闭" onClick={close}>
            <X />
          </button>
        </div>
        {modal === "stats" && <Stats p={p} />}
        {modal === "level" && (
          <LevelTest
            apply={(level) => {
              patch({ level, current: null });
              go("courses");
            }}
          />
        )}
        {modal === "user" && (
          <>
            <div className="people">
              {people.map((person) => (
                <button key={person.id} onClick={() => activate(person)}>
                  <span className="face">
                    {person.path < 0 ? (
                      <Art name="yuzu" />
                    ) : (
                      paths[person.path].face
                    )}
                  </span>
                  <div>
                    <b>{person.name}</b>
                    <small>
                      {ageLabel(person.age)} · {levels[person.level]} ·{" "}
                      {person.stars} 颗星星
                    </small>
                  </div>
                  {p.id === person.id && <Check color="var(--orange)" />}
                </button>
              ))}
            </div>
            <button className="y-btn wide" onClick={() => open("new")}>
              <Plus />
              添加学习者
            </button>
            <div className="profile-links">
              {[
                ["stats", "成长足迹", Trophy],
                ["settings", "学习设置", Settings],
                ["level", "测测我的水平", Lightbulb],
                ["install", android ? "关于柚子英语" : "安装到设备", Plus],
              ].map(([id, label, I]) => (
                <button key={id} onClick={() => open(id)}>
                  <I />
                  {label}
                  <ChevronRight />
                </button>
              ))}
            </div>
            <p className="tip">
              档案保存在本机。清除应用或网站数据会清空学习记录。
            </p>
          </>
        )}
        {(modal === "settings" || modal === "new") && (
          <>
            <label>
              昵称
              <input
                value={name}
                onChange={(e) => setName(e.target.value)}
                maxLength={10}
                placeholder="输入你的昵称"
              />
            </label>
          </>
        )}
        {["settings", "new", "path"].includes(modal) && (
          <>
            <h3>年龄段</h3>
            <PathPicker index={draft.age} set={pickPath} />
            <h3>英语水平</h3>
            <Choices
              className="test-levels"
              items={levels.map((n, i) => [i, "L" + (i + 1) + " " + n])}
              value={draft.level}
              select={(level) => edit({ level })}
            />
            <p>{levelGuides[draft.level]}</p>
            {modal === "new" && draft.large && (
              <p>新档案将启用大字和慢速朗读，可在设置中调整。</p>
            )}
            {modal === "path" && (
              <p className="tip">
                更换分级会调整课程和练习。每个分级的闯关进度单独保存。
              </p>
            )}
          </>
        )}
        {(modal === "goal" || modal === "settings") && (
          <>
            {modal === "goal" ? (
              <p>选一段轻松能完成的时间，随时可以更改。</p>
            ) : (
              <h3>每日目标</h3>
            )}
            <Choices
              items={[5, 10, 15, 20, 30].map((n) => [n, n + " 分钟"])}
              value={draft.goal}
              select={(goal) => edit({ goal })}
            />
          </>
        )}
        {modal === "settings" && (
          <>
            <h3>朗读速度</h3>
            <Choices
              items={[
                [0.65, "很慢"],
                [0.75, "慢速"],
                [0.85, "舒缓"],
                [0.9, "适中"],
                [1, "正常"],
                [1.15, "较快"],
              ]}
              value={draft.speed}
              select={(speed) => {
                edit({ speed });
                speak("Hello! Nice to meet you.", false, speed);
              }}
            />
            <div className="switches">
              {[
                ["large", "大字模式"],
                ["autoplay", "自动朗读"],
                ["sfx", "答题音效"],
              ].map(([k, v]) => (
                <button
                  key={k}
                  role="switch"
                  aria-checked={draft[k]}
                  onClick={() => edit({ [k]: !draft[k] })}
                >
                  {v}
                  <span />
                </button>
              ))}
            </div>
          </>
        )}
        {["settings", "new", "goal", "path"].includes(modal) && (
          <>
            {problem && <p role="alert">{problem}</p>}
            <button className="y-btn wide" onClick={submit}>
              {modal === "new"
                ? "创建并开始学习"
                : modal === "path"
                  ? "确认分级"
                  : "保存设置"}
            </button>
          </>
        )}
        {modal === "install" && (
          <div className="instructions">
            <Art name="yuzu" />
            <h3>
              {android ? "柚子英语 · Android 1.0.0" : "把柚子英语放到桌面"}
            </h3>
            {android ? (
              <>
                <p>
                  课程、游戏和英汉词典均可离线使用。朗读使用手机的英语语音包。录音只供本机回放。
                </p>
                <p>
                  学习档案保存在本应用中，与网页端分开。卸载前可到「我的词库」导出个人词表。
                </p>
                <p>
                  <a href="https://github.com/impulseeee/yuzu-english/releases">
                    查看 GitHub 发布版本
                  </a>
                </p>
              </>
            ) : location.protocol === "file:" ? (
              <p>
                当前是离线单文件版。保存此文件，双击即可随时学习。请在同一浏览器、同一路径打开，以保留进度。
              </p>
            ) : (
              <>
                <p>
                  苹果手机或平板可在 Safari 中点“分享”，选择“添加到主屏幕”。
                </p>
                <p>
                  安卓手机和电脑可从 Chrome 或 Edge
                  菜单中选择“安装应用”或“添加到主屏幕”。
                </p>
                {install && (
                  <button className="y-btn wide" onClick={install}>
                    立即安装
                  </button>
                )}
                <p>
                  首次联网加载完成后可离线练习。朗读取决于设备安装的英语语音包。
                </p>
              </>
            )}
          </div>
        )}
      </div>
    </dialog>
  );
}
