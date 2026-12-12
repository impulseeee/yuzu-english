import test from "node:test";
import assert from "node:assert/strict";
import { courses } from "../src/content.js";
import {
  achievements,
  active,
  dayKey,
  emptyDay,
  initialState,
  levels,
  newProfile,
  offsetDay,
  paths,
  quotes,
  readState,
  record,
  reviewItems,
  storageKey,
  streak,
  unique,
  updateTime,
  wordKey,
} from "../src/model.js";

const [hello, name, nice] = courses[0].words;
const text = (value, field) => {
  assert.equal(typeof value, "string", field);
  assert.ok(value.trim() && !value.includes("undefined"), field);
};

test("课程标识可以唯一定位到五个难度的每一课", () => {
  assert.equal(levels.length, 5);
  assert.equal(new Set(courses.map((c) => c.id)).size, courses.length);
  for (const c of courses) {
    for (const key of ["id", "icon", "title", "en", "tip"])
      text(c[key], c.id + "." + key);
    assert.ok(Number.isInteger(c.level) && levels[c.level], c.id);
  }
  for (const level of levels.keys()) {
    assert.ok(
      courses.filter((c) => c.level === level).length >= 6,
      levels[level],
    );
  }
  assert.ok(quotes.length >= 7);
  for (const [en, zh] of quotes) {
    assert.match(en, /[a-z]/i);
    assert.match(zh, /\p{Script=Han}/u);
  }
});

test("每课有完整的双语词条、音标、例句和对话", () => {
  for (const c of courses) {
    assert.ok(c.words.length >= 6, c.id);
    assert.ok(c.dialogue.length >= 4, c.id);
    for (const key of ["en", "zh"]) {
      const labels = c.words.map((w) => w[key].trim().toLowerCase());
      assert.equal(new Set(labels).size, labels.length, c.id + " " + key);
    }
    for (const w of [...c.words, ...c.dialogue]) {
      assert.match(w.en, /[a-z]/i, c.id);
      assert.match(w.zh, /\p{Script=Han}/u, c.id);
    }
    for (const w of c.words) {
      text(w.ipa, c.id + " " + w.en);
      assert.match(w.ipa, /^\/[^/]+\/$/);
      assert.ok(
        w.example.toLowerCase().includes(w.en.toLowerCase()),
        c.id + " " + w.en,
      );
      assert.match(w.translation, /\p{Script=Han}/u, c.id);
    }
  }
});

test("每课的测验有三个不同的选项、有效答案下标和解释", () => {
  for (const c of courses) {
    assert.ok(c.quiz.length >= 2, c.id);
    for (const { q, options, answer, why } of c.quiz) {
      text(q, c.id + " question");
      text(why, c.id + " explanation");
      assert.equal(options.length, 3, q);
      for (const option of options) text(option, q);
      assert.equal(
        new Set(options.map((s) => s.trim().toLowerCase())).size,
        3,
        q,
      );
      assert.ok(
        Number.isInteger(answer) && answer >= 0 && answer < options.length,
        q,
      );
    }
  }
});

test("五个难度各自的词库都能提供一整轮配对、拼词和组句题目", () => {
  for (const level of levels.keys()) {
    const pool = unique(
      courses.filter((c) => c.level === level).flatMap((c) => c.words),
    );
    // The games need unambiguous pairs, not just a minimum count of rows.
    const available = (words, left, right) => {
      const key = (field) => (w) =>
        w[field].toLowerCase().replace(/[\s\p{P}]/gu, "");
      return unique(unique(words, key(left)), key(right)).length;
    };
    const spelling = pool.filter((w) => /^[a-z]{2,13}$/i.test(w.en));
    const ordering = pool.filter((w) => {
      const parts = w.example.trim().split(/\s+/);
      return parts.length >= 2 && parts.length <= 12;
    });
    assert.ok(available(pool, "en", "zh") >= 5, levels[level] + " 配对");
    assert.ok(available(spelling, "en", "zh") >= 4, levels[level] + " 拼词");
    assert.ok(
      available(ordering, "example", "translation") >= 3,
      levels[level] + " 组句",
    );
  }
});

test("同名学习者仍有独立档案，慢学路径开启大字和慢速", () => {
  const state = initialState();
  assert.equal(state.people.length, 1);
  assert.equal(state.people[0].id, state.current);
  const child = newProfile("小柚子", 0);
  const slow = newProfile(
    "小柚子",
    paths.findIndex((p) => p.large),
  );
  assert.notEqual(child.id, slow.id);
  assert.equal(child.level, 0);
  assert.equal(child.large, false);
  assert.equal(slow.large, true);
  assert.ok(slow.speed < 1);
  child.fav.push(wordKey(hello));
  child.steps.a1 = 2;
  assert.deepEqual(slow.fav, []);
  assert.deepEqual(slow.steps, {});
  assert.deepEqual(slow.learned, {});
});

test("恢复活动档案，无法读取或档案损坏时仍然可以学习", (t) => {
  const previous = Object.getOwnPropertyDescriptor(globalThis, "localStorage");
  t.after(() => {
    if (previous) Object.defineProperty(globalThis, "localStorage", previous);
    else delete globalThis.localStorage;
  });
  const people = [newProfile("甲"), newProfile("乙")];
  const saved = { current: people[1].id, people };
  let raw = JSON.stringify(saved);
  const storage = {
    getItem(key) {
      return key === storageKey ? raw : null;
    },
  };
  Object.defineProperty(globalThis, "localStorage", {
    configurable: true,
    value: storage,
  });
  assert.deepEqual(readState(), saved);
  for (raw of [null, "{", JSON.stringify({ current: "missing", people })]) {
    const reset = readState();
    assert.equal(reset.current, reset.people[0].id);
    assert.equal(reset.people.length, 1);
  }
  storage.getItem = () => {
    throw new Error("Storage unavailable");
  };
  assert.equal(readState().people.length, 1);
});

test("结课只清除本课断点，重复结课不重复累加已完成课数", () => {
  const p = { ...newProfile(), current: "a1", steps: { a1: 3, b2: 1 } };
  const next = record(p, "lesson", { words: [hello], stars: 10 }, "a1");
  const repeated = record(next, "lesson", { words: [hello], stars: 10 }, "a1");
  assert.equal(next.current, null);
  assert.deepEqual(next.steps, { b2: 1 });
  assert.deepEqual(repeated.completed, ["a1"]);
  assert.equal(next.stars, 10);
  assert.ok(achievements.find(([title]) => title === "初次启航")[3](next));
  assert.deepEqual(p.completed, []);
  assert.deepEqual(p.steps, { a1: 3, b2: 1 });
  assert.deepEqual(p.learned, {});
  assert.deepEqual(p.history, {});
});

test("各类练习按类型累计，游戏不会改写正在学的课程", () => {
  const p = { ...newProfile(), current: "b1" };
  let next = updateTime(updateTime(p, 27), 35);
  const kinds = [
    "listen",
    "speak",
    "games",
    "games",
    "games",
    "cards",
    "review",
  ];
  for (const kind of kinds) {
    next = record(next, kind, { words: [hello, hello, name], stars: 2 });
  }
  assert.equal(next.current, "b1");
  assert.equal(next.stars, kinds.length * 2);
  assert.deepEqual(next.history[dayKey()], {
    ...emptyDay(),
    seconds: 62,
    words: 4,
    listens: 1,
    spoken: 1,
    games: 3,
    stars: 14,
  });
  assert.equal(
    achievements.find(([title]) => title === "游乐高手")[3](next),
    true,
  );
  assert.deepEqual(p.history, {});
});

test("答错当天重练，答对后间隔递增且保留历史错误次数", () => {
  const k = wordKey(hello);
  const same = { ...hello, en: "  HELLO " };
  assert.equal(wordKey(same), k);
  assert.notEqual(wordKey({ ...same, zh: "其他释义" }), k);
  let p = record(newProfile(), "games", {
    words: [hello, name],
    wrong: [hello, same],
  });
  assert.deepEqual(p.learned[k], {
    stage: 0,
    errors: 1,
    due: dayKey(),
    last: dayKey(),
  });
  assert.deepEqual(reviewItems(p, [name, hello, nice]), [hello]);
  assert.deepEqual(reviewItems(p, [name, hello, nice], offsetDay(1)), [
    hello,
    name,
  ]);
  for (const delay of [1, 3, 7, 14, 30, 30]) {
    p = record(p, "review", { words: [hello, same] });
    assert.equal(p.learned[k].due, offsetDay(delay));
    assert.equal(p.learned[k].errors, 1);
    assert.deepEqual(reviewItems(p, [hello], offsetDay(delay - 1)), []);
    assert.deepEqual(reviewItems(p, [hello], offsetDay(delay)), [hello]);
  }
  const reset = record(p, "review", { wrong: [hello] });
  assert.equal(reset.learned[k].errors, 2);
  assert.equal(reset.learned[k].stage, 0);
  assert.equal(reset.learned[k].due, dayKey());
  assert.equal(p.learned[k].stage, 5);
});

test("连续学习跨年也能计数，今天未开始时保留昨天的连续天数", () => {
  const date = new Date(2027, 0, 1, 12);
  assert.equal(dayKey(date), "2027-01-01");
  assert.equal(offsetDay(-1, date), "2026-12-31");
  assert.equal(offsetDay(-1, new Date(2024, 2, 1, 12)), "2024-02-29");
  assert.equal(active({ seconds: 59, stars: 0 }), false);
  assert.equal(active({ seconds: 60, stars: 0 }), true);
  assert.equal(active({ seconds: 0, stars: 1 }), true);
  const history = {
    "2026-12-28": { seconds: 65 },
    "2026-12-30": { stars: 2 },
    "2026-12-31": { seconds: 61 },
  };
  assert.equal(streak({ history }, date), 2);
  history["2027-01-01"] = { stars: 1 };
  assert.equal(streak({ history }, date), 3);
  assert.equal(streak({ history }, new Date(2027, 0, 3, 12)), 0);
});
