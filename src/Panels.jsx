import React, { useState, useEffect, useRef } from "react";
import {
  Search,
  ChevronRight,
  BookOpen,
  Check,
  Plus,
  Volume2,
  Trophy,
  ArrowLeft,
  ArrowRight,
  Star,
  RefreshCw,
  X,
  Heart,
  Lightbulb,
  BookMarked,
  ChartNoAxesColumn,
  Settings,
  Pencil,
  Turtle,
  Headphones,
} from "lucide-react";
import {
  levels,
  paths,
  wordKey,
  achievements,
  newProfile,
  streak,
  offsetDay,
  dayKey,
  stages,
  active,
} from "./model";
import { courses } from "./content";
import { Art } from "./Home";
import { Fav, Voice } from "./Practice";
export function CourseList({ profile: p, start, go, open }) {
  const [level, change] = useState(p.level);
  const [q, setQ] = useState("");
  const list = courses.filter((c) =>
    q.trim()
      ? [c.title, c.en, ...c.words.flatMap((w) => [w.zh, w.en])]
          .join(" ")
          .toLowerCase()
          .includes(q.toLowerCase().trim())
      : c.level === level,
  );
  return (
    <section className="browse">
      <div className="page-heading">
        <div>
          <h1>全部课程</h1>
          <p>
            已完成 {p.completed.length} / {courses.length} 课 ·
            自由选择感兴趣的主题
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
      <div className="toolstrip">
        <div className="chips">
          {levels.map((l, i) => (
            <button
              key={l}
              aria-pressed={level === i && !q.trim()}
              onClick={() => {
                change(i);
                setQ("");
              }}
            >
              {l}
            </button>
          ))}
        </div>
        <SearchBox value={q} set={setQ} placeholder="搜索全部课程或单词" />
      </div>
      <div className="course-grid">
        {list.map((c) => {
          const idx = courses.indexOf(c),
            step = p.steps[c.id],
            done = p.completed.includes(c.id);
          return (
            <button
              className={"y-card course c-" + c.level}
              key={c.id}
              onClick={() => start(c)}
            >
              <div>
                <span className="course-icon">{c.icon}</span>
                <span className="tag">第 {idx + 1} 课</span>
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
export function Library({
  profile: p,
  words,
  due,
  speak,
  toggleFav,
  isFav,
  practice,
}) {
  const [tab, select] = useState(0),
    [query, search] = useState(""),
    [expanded, expand] = useState(null),
    [max, setMax] = useState(16);
  const tabs = ["全部词条", "已收藏", "已学习", "待复习", "错词本"];
  const learned = (w) => p.learned[wordKey(w)];
  const filtered = [
    words,
    words.filter(isFav),
    words.filter(learned),
    due,
    words.filter((w) => learned(w)?.errors > 0),
  ];
  const matches = filtered[tab].filter((w) =>
    (w.en + w.zh).toLowerCase().includes(query.trim().toLowerCase()),
  );
  const empty = [
    "",
    "点击爱心，就能把单词收进这里。",
    "学完一课或一轮练习，单词会出现在这里。",
    "今天没有到期的词。可以再练一组新词！",
    "目前还没有错词。",
  ];
  return (
    <section className="browse">
      <div className="page-heading">
        <div>
          <h1>我的词库</h1>
          <p>学过的词会在 1、3、7、14、30 天后安排复习，答错可立即重练。</p>
        </div>
        <button
          className="y-btn"
          disabled={!matches.length}
          onClick={() => practice("review", matches)}
        >
          <RefreshCw size={20} />
          练习当前列表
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
                setMax(16);
                search("");
                expand(null);
              }}
            >
              {l} {filtered[i].length}
            </button>
          ))}
        </div>
        <SearchBox
          value={query}
          set={(v) => {
            search(v);
            setMax(16);
          }}
          placeholder="输入英文或中文"
        />
      </div>
      <div className="word-list">
        {matches.slice(0, max).map((w) => {
          const id = wordKey(w),
            entry = learned(w);
          return (
            <div key={id} className="word-item y-card">
              <div className="word-line">
                <button
                  aria-label={"朗读 " + w.en}
                  className="voice"
                  onClick={() => speak(w.en)}
                >
                  <Volume2 />
                </button>
                <button
                  className="entry"
                  aria-expanded={expanded === id}
                  onClick={() => expand(expanded === id ? null : id)}
                >
                  <span>
                    <strong lang="en">{w.en}</strong>
                    <small>{w.ipa}</small>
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
                  <button onClick={() => speak(w.example)} lang="en">
                    {w.example} <Volume2 size={20} />
                  </button>
                  <p>{w.translation}</p>
                  <button
                    className="tool"
                    onClick={() => practice("speak", [w])}
                  >
                    跟读这句
                  </button>
                </div>
              )}
            </div>
          );
        })}
      </div>
      {matches.length > max && (
        <button className="show-more" onClick={() => setMax(max + 32)}>
          查看更多
        </button>
      )}
      {!matches.length && (
        <Empty
          text={query ? "没有找到匹配的单词。" : empty[tab]}
          click={() => {
            search("");
            select(0);
          }}
          label="浏览全部词条"
        />
      )}
    </section>
  );
}
function Choices({ items, value, select }) {
  return (
    <div className="chips">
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
      {paths.map((option, i) => (
        <button key={i} onClick={() => set(i)} aria-pressed={i === index}>
          <span>{option.face}</span>
          <div>
            <b>{option.name}</b>
            <small>{option.desc}</small>
          </div>
        </button>
      ))}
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
];
function LevelTest({ apply }) {
  const [i, next] = useState(0),
    [score, set] = useState(0),
    [choice, pick] = useState(-1);
  if (i === checkup.length) {
    const recommendation = score < 3 ? 0 : score < 5 ? 1 : score < 7 ? 2 : 3;
    return (
      <div className="test-result">
        <Art name="yuzu" />
        <p>答对 {score} / 8 题</p>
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
      <p>选课小测 · 第 {i + 1} / 8 题</p>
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
          {i === 7 ? "查看推荐" : "下一题"}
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
    [draft, setDraft] = useState({ ...p }),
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
    const x = paths[i];
    edit({
      path: i,
      level: x.level,
      goal: x.goal,
      speed: x.speed,
      large: !!x.large,
    });
  }
  const names = {
    goal: "每日学习目标",
    settings: "学习设置",
    stats: "成长足迹",
    user: "学习档案",
    new: "添加学习者",
    level: "测测我的水平",
    install: "安装到设备",
  };
  function submit() {
    if (modal === "goal") {
      patch({ goal: draft.goal });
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
      activate(newProfile(name.trim(), draft.path), true);
      return;
    }
    const { path, level, goal, large, speed, sfx, autoplay } = draft;
    patch({
      name: name.trim(),
      path,
      level,
      goal,
      large,
      speed,
      sfx,
      autoplay,
      ...(level !== p.level ? { current: null } : {}),
    });
    close();
    if (level !== p.level) go("home");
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
                      {levels[person.level]} · {person.stars} 颗星星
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
                ["install", "安装到设备", Plus],
              ].map(([id, label, I]) => (
                <button key={id} onClick={() => open(id)}>
                  <I />
                  {label}
                  <ChevronRight />
                </button>
              ))}
            </div>
            <p className="tip">
              档案保存在本设备的当前浏览器中。清除浏览器数据会清空学习记录。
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
            <h3>选择学习模式</h3>
            <PathPicker index={draft.path} set={pickPath} />
            {modal === "settings" && (
              <>
                <h3>推荐难度</h3>
                <Choices
                  items={levels.map((n, i) => [i, n])}
                  value={draft.level}
                  select={(level) => edit({ level })}
                />
              </>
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
        {["settings", "new", "goal"].includes(modal) && (
          <>
            {problem && <p role="alert">{problem}</p>}
            <button className="y-btn wide" onClick={submit}>
              {modal === "new" ? "创建并开始学习" : "保存设置"}
            </button>
          </>
        )}
        {modal === "install" && (
          <div className="instructions">
            <Art name="yuzu" />
            <h3>把柚子英语放到桌面</h3>
            {location.protocol === "file:" ? (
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
