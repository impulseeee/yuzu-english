export const levels = ["启蒙乐园", "日常入门", "实用进阶", "自在表达"];
export const paths = [
  {
    name: "少儿启蒙",
    desc: "认识单词，玩中学",
    face: "🐣",
    level: 0,
    goal: 5,
    speed: 0.75,
  },
  {
    name: "校园成长",
    desc: "练听说，学会表达",
    face: "🎒",
    level: 1,
    goal: 10,
    speed: 0.9,
  },
  {
    name: "成人实用",
    desc: "日常沟通与职场",
    face: "☕",
    level: 2,
    goal: 15,
    speed: 1,
  },
  {
    name: "轻松慢学",
    desc: "大字、慢速、短练习",
    face: "🌿",
    level: 1,
    goal: 5,
    speed: 0.65,
    large: true,
  },
];
export const quotes = [
  ["Every day is a new start.", "每一天都是新的开始。"],
  ["Good things take time.", "美好的事物值得等待。"],
  ["Little steps add up.", "小小的进步会积少成多。"],
  ["The sky is full of possibilities.", "天空中有无限的可能。"],
  ["Let's give it a try!", "我们试试看吧！"],
  ["You can learn at your own pace.", "你可以按自己的节奏学习。"],
  ["It’s okay to make mistakes.", "犯错也没关系。"],
  ["A smile opens many doors.", "微笑能拉近人与人之间的距离。"],
  ["I’m proud of you.", "我为你感到骄傲。"],
  ["One step at a time.", "一步一步来。"],
  ["Practice makes progress.", "练习带来进步。"],
  ["Stay curious and keep exploring.", "保持好奇，继续探索。"],
  ["There’s always more to learn.", "学无止境。"],
  ["What a beautiful day!", "多美好的一天啊！"],
  ["Thank you for being here.", "谢谢你在这里。"],
  ["Tomorrow is another chance.", "明天又有新的机会。"],
];
export const storageKey = "yuzu.study.v1";
export const dayKey = (date = new Date()) =>
  [
    date.getFullYear(),
    String(date.getMonth() + 1).padStart(2, "0"),
    String(date.getDate()).padStart(2, "0"),
  ].join("-");
export function offsetDay(n, from = new Date()) {
  const d = new Date(from);
  d.setDate(d.getDate() + n);
  return dayKey(d);
}
export function newProfile(name = "小柚子", path = -1) {
  const settings = paths[path] || { goal: 10, level: 0, speed: 0.85 };
  return {
    id: crypto.randomUUID?.() ?? Array.from(crypto.getRandomValues(new Uint32Array(4))).join("-"),
    name,
    path,
    level: settings.level,
    goal: settings.goal,
    speed: settings.speed,
    large: !!settings.large,
    sfx: true,
    autoplay: true,
    stars: 0,
    history: {},
    fav: [],
    learned: {},
    completed: [],
    steps: {},
    current: null,
    created: dayKey(),
  };
}
export function initialState() {
  const p = newProfile();
  return { current: p.id, people: [p] };
}
export function readState() {
  try {
    const data = JSON.parse(localStorage.getItem(storageKey));
    if (
      Array.isArray(data?.people) &&
      data.people.some((p) => p?.id === data.current)
    ) {
      const people = data.people
        .filter((p) => p && typeof p.name === "string" && p.id)
        .map((saved) => {
          const p = { ...newProfile(), ...saved };
          for (const k of ["steps", "history", "learned"])
            if (!p[k] || typeof p[k] !== "object") p[k] = {};
          for (const k of ["completed", "fav"])
            if (!Array.isArray(p[k])) p[k] = [];
          return p;
        });
      if (people.some((p) => p.id === data.current))
        return { current: data.current, people };
    }
  } catch {}
  return initialState();
}
export const emptyDay = () => ({
  seconds: 0,
  lessons: 0,
  words: 0,
  listens: 0,
  spoken: 0,
  games: 0,
  stars: 0,
});
export const active = (d) => !!d && (d.seconds >= 60 || d.stars > 0);
export function streak(profile, now = new Date()) {
  let start = active(profile.history[dayKey(now)]) ? 0 : -1,
    count = 0;
  while (active(profile.history[offsetDay(start - count, now)])) count++;
  return count;
}
export function updateTime(p, seconds) {
  const day = dayKey(),
    d = p.history[day] || emptyDay();
  return {
    ...p,
    history: { ...p.history, [day]: { ...d, seconds: d.seconds + seconds } },
  };
}
export const wordKey = (w) => w.en.toLowerCase().trim() + "|" + w.zh;
export const stages = [0, 1, 3, 7, 14, 30];
export function record(p, kind, result, lessonId) {
  const day = dayKey(),
    d = { ...(p.history[day] || emptyDay()) };
  const learned = { ...p.learned },
    steps = { ...p.steps },
    completed = [...p.completed];
  const mistakes = new Set((result.wrong || []).map(wordKey));
  const words = new Set([...(result.words || []).map(wordKey), ...mistakes]);
  for (const k of words) {
    const record = learned[k] || { stage: 0, errors: 0 };
    const wrong = mistakes.has(k);
    const stage = wrong ? 0 : Math.min(record.stage + 1, stages.length - 1);
    learned[k] = {
      stage,
      errors: record.errors + Number(wrong),
      due: offsetDay(stages[stage]),
      last: day,
    };
  }
  if (kind === "lesson") {
    d.lessons++;
    if (!completed.includes(lessonId)) completed.push(lessonId);
    delete steps[lessonId];
  }
  if (kind === "listen") d.listens++;
  if (kind === "speak") d.spoken++;
  if (kind === "cards" || kind === "review") d.words += words.size;
  if (kind === "games") d.games++;
  const points = result.stars || 0;
  d.stars += points;
  return {
    ...p,
    learned,
    steps,
    completed,
    stars: p.stars + points,
    history: { ...p.history, [day]: d },
    current: kind === "lesson" ? null : p.current,
  };
}
export function unique(items, key = wordKey) {
  const keys = new Set();
  return items.filter((x) => {
    const k = key(x);
    if (keys.has(k)) return false;
    keys.add(k);
    return true;
  });
}
export function shuffle(arr) {
  const a = arr.slice();
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}
export function reviewItems(profile, words, day = dayKey()) {
  return words
    .filter((w) => profile.learned[wordKey(w)]?.due <= day)
    .sort((a, b) => {
      const x = profile.learned[wordKey(a)],
        y = profile.learned[wordKey(b)];
      return x.stage - y.stage || x.due.localeCompare(y.due);
    });
}
export const achievements = [
  ["初次启航", "学完第一课", "📚", (p) => p.completed.length > 0],
  [
    "单词收藏家",
    "学习 20 个词条",
    "💎",
    (p) => Object.keys(p.learned).length >= 20,
  ],
  [
    "金耳朵",
    "完成 3 轮听力",
    "🎧",
    (p) => Object.values(p.history).reduce((n, d) => n + d.listens, 0) >= 3,
  ],
  [
    "开口达人",
    "完成一次跟读",
    "🎙️",
    (p) => Object.values(p.history).some((d) => d.spoken),
  ],
  [
    "游乐高手",
    "完成 3 局游戏",
    "🏆",
    (p) => Object.values(p.history).reduce((n, d) => n + d.games, 0) >= 3,
  ],
  ["闪亮之星", "获得 100 颗星星", "🌟", (p) => p.stars >= 100],
  [
    "坚持的力量",
    "连续 3 天学习",
    "🔥",
    (p) =>
      Object.keys(p.history).some(
        (k) => streak(p, new Date(k + "T12:00:00")) >= 3,
      ),
  ],
  ["探索家", "学完 12 节课", "🚀", (p) => p.completed.length >= 12],
];
