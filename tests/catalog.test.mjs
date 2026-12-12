import test from "node:test";
import assert from "node:assert/strict";
import { courses } from "../src/content.js";
import { packs } from "../src/packs.js";
import {
  afterLesson,
  coursePlan,
  coursesFor,
  recommend,
  topics,
  vocabulary,
} from "../src/catalog.js";
import {
  ages,
  changeTrack,
  levels,
  newProfile,
  readState,
  record,
  storageKey,
  trackKey,
  wordKey,
} from "../src/model.js";

const ids = (items) => items.map((item) => item.id);

// Keep a v1 fixture independent of newProfile so new defaults cannot hide a migration bug.
const legacyIds = [..."abcd"].flatMap((letter) =>
  Array.from({ length: 6 }, (_, i) => letter + (i + 1)),
);

test("旧版 24 个课程编号仍能定位原课程和对应难度", () => {
  const firstWords = [
    "hello", "red", "mom", "one", "lion", "hand",
    "pencil", "sunny", "shirt", "menu", "library", "wake up",
    "station", "reservation", "backpack", "garden", "camera", "picnic",
    "suggest", "concern", "experience", "reusable", "receipt", "at first",
  ];
  legacyIds.forEach((id, i) => {
    const course = courses.find((item) => item.id === id);
    assert.ok(course, id);
    assert.equal(course.age, -1, id);
    assert.equal(course.level, Math.floor(i / 6), id);
    assert.ok(course.words.some((w) => w.en === firstWords[i]), id);
  });
});

test("老档案升级后保留课程、断点、词条、星星和语速，不用旧路径猜测年龄", (t) => {
  const old = {
    id: "v1-user",
    name: "小林",
    path: 3,
    level: 3,
    large: true,
    speed: 0.65,
    current: "d6",
    steps: { d6: 7 },
    completed: legacyIds.slice(0, -1),
    fav: ["hello|你好", "reservation|预订", "at first|起初"],
    learned: { "hello|你好": { stage: 2, errors: 1, due: "2026-12-12" } },
    stars: 236,
    history: { "2026-12-11": { stars: 10, lessons: 1, seconds: 95 } },
  };
  const raw = JSON.stringify({ current: old.id, people: [old] });
  const desc = Object.getOwnPropertyDescriptor(globalThis, "localStorage");
  Object.defineProperty(globalThis, "localStorage", {
    configurable: true,
    value: { getItem: (key) => key === "yuzu.study.v1" ? raw : null },
  });
  t.after(() => {
    if (desc) Object.defineProperty(globalThis, "localStorage", desc);
    else delete globalThis.localStorage;
  });

  assert.equal(storageKey, "yuzu.study.v1");
  const state = readState();
  assert.equal(state.current, old.id);
  const [p] = state.people;
  for (const key of Object.keys(old)) assert.deepEqual(p[key], old[key], key);
  assert.equal(p.age, -1);
  assert.deepEqual(p.gameMap, {});
  const plan = coursePlan(p.age, p.level);
  assert.equal(recommend(plan, p).id, old.current);
  assert.ok(p.completed.every((id) => ids(plan).includes(id)));
  const keys = new Set(vocabulary().map(wordKey));
  assert.ok(p.fav.every((key) => keys.has(key)));
});

test("90 课与 20 个词包覆盖四年龄五难度，每组优先列出三节定制课和一个十词包", () => {
  assert.equal(ages.length, 4);
  assert.equal(levels.length, 5);
  assert.equal(courses.length, 90);
  assert.equal(packs.length, 20);
  assert.equal(new Set(ids(topics)).size, 110);
  assert.deepEqual(coursesFor(-1, -1), courses);
  for (const age of ages.keys()) {
    for (const level of levels.keys()) {
      const code = "abcde"[level] + age;
      const expected = [1, 2, 3].map((i) => code + "-" + i);
      const list = coursesFor(age, level);
      assert.deepEqual(ids(list.slice(0, 3)), expected, code);
      assert.deepEqual(ids(list.filter((c) => c.age === age)), expected, code);
      assert.ok(list.every((c) => c.level === level && [age, -1].includes(c.age)), code);
      const extensions = packs.filter((p) => p.age === age && p.level === level);
      assert.deepEqual(ids(extensions), ["pack-" + code]);
      assert.equal(extensions[0].words.length, 10, code);
      const plan = coursePlan(age, level);
      assert.deepEqual(plan.slice(0, list.length), list, code);
      assert.equal(plan.length, new Set(ids(plan)).size, code);
      assert.deepEqual(new Set(ids(plan)), new Set(ids(coursesFor(age, -1))), code);
    }
  }
});

test("740 个内置英文词目去重，词包的音标、双语例句和来源完整", () => {
  const all = vocabulary();
  assert.equal(topics.flatMap((t) => t.words).length, 740);
  assert.equal(all.length, 740);
  assert.equal(new Set(all.map(wordKey)).size, 740);
  assert.equal(new Set(all.map((w) => w.en.trim().toLowerCase())).size, 740);
  for (const pack of packs) {
    assert.ok(pack.icon && pack.title && pack.pack, pack.id);
    const words = vocabulary(pack.age, pack.level, pack.id);
    assert.deepEqual(words.map(wordKey), pack.words.map(wordKey), pack.id);
    for (const w of words) {
      const label = pack.id + " " + w.en;
      assert.match(w.en, /[a-z]/i, label);
      assert.match(w.zh, /\p{Script=Han}/u, label);
      assert.match(w.ipa, /^\/[^/]+\/$/, label);
      assert.ok(!w.ipa.includes("undefined") && w.ipa.slice(1, -1).trim(), label);
      assert.ok(w.example.toLowerCase().includes(w.en.toLowerCase()), label);
      assert.match(w.translation, /\p{Script=Han}/u, label);
      assert.equal(w.source, pack.title, label);
      assert.equal(w.topicId, pack.id, label);
      assert.equal(w.level, pack.level, label);
      assert.equal(w.age, pack.age, label);
    }
  }
});

test("词库同时筛选年龄、水平、专题，通用课按适用年龄出现", () => {
  for (const age of ages.keys()) {
    for (const level of levels.keys()) {
      const expected = [
        ...coursesFor(age, level),
        ...packs.filter((p) => p.age === age && p.level === level),
      ];
      const pool = vocabulary(age, level);
      assert.deepEqual(new Set(pool.map((w) => w.topicId)), new Set(ids(expected)));
      assert.equal(pool.length, expected.reduce((sum, t) => sum + t.words.length, 0));
    }
  }
  assert.equal(vocabulary(2, 3, "d1").length, 6);
  assert.deepEqual(vocabulary(0, 3, "d1"), []);
  assert.equal(vocabulary(-1, 0, "a2").length, 6);
  assert.deepEqual(vocabulary(2, -1, "a2"), []);
  assert.equal(vocabulary(3, -1, "pack-e3").length, 10);
  assert.deepEqual(vocabulary(3, 0, "pack-e3"), []);
  assert.deepEqual(vocabulary(2, 4, "pack-e3"), []);
  assert.deepEqual(vocabulary(-1, -1, "missing-topic"), []);
});

test("同一档案切换年龄和水平，返回时接续原断点和闯关星级", () => {
  const start = {
    ...newProfile("阿林", 0),
    current: "a0-2",
    completed: ["a0-1"],
    fav: ["hello|你好"],
    steps: { "a0-2": 3 },
    stars: 10,
  };
  const game = (p, stageStars) =>
    record(p, "games", { stageId: 1, stageStars, stars: 2 });
  const child = game(start, 3);
  const switched = changeTrack(child, 3, 4);
  assert.equal(switched.current, null);
  assert.equal(switched.gameMap[trackKey(switched)], undefined);
  assert.equal(recommend(coursePlan(3, 4), switched).id, "e3-1");
  const senior = game({ ...switched, current: "e3-1", steps: { ...switched.steps, "e3-1": 5 } }, 1);
  assert.equal(changeTrack(senior, 3, 4).current, "e3-1");
  assert.equal(changeTrack(senior, 3, 1).current, null);
  const back = changeTrack(senior, 0, 0);
  assert.equal(back.id, start.id);
  assert.equal(back.stars, 14);
  assert.deepEqual(back.fav, start.fav);
  assert.deepEqual(back.completed, start.completed);
  assert.equal(back.gameMap[trackKey(child)][1], 3);
  assert.equal(back.gameMap[trackKey(senior)][1], 1);
  assert.equal(recommend(coursePlan(0, 0), back).id, "a0-2");
  assert.deepEqual(back.steps, { "a0-2": 3, "e3-1": 5 });
  assert.deepEqual(start.steps, { "a0-2": 3 });
});

test("推荐优先当前课和本级断点，下一课跳过已完成项并能循环回首课", () => {
  const plan = coursePlan(2, 2);
  const [first, second, third, fourth] = plan;
  const p = { ...newProfile("清", 2), completed: [first.id, third.id] };
  assert.equal(recommend(plan, p), second);
  assert.equal(recommend(plan, { ...p, steps: { [fourth.id]: 2 } }), fourth);
  assert.equal(recommend(plan, {
    ...p, current: second.id, steps: { [fourth.id]: 2 },
  }), second);
  assert.equal(recommend(plan, { ...p, current: "a0-2" }), second);
  assert.equal(afterLesson(plan, second, p.completed), fourth);
  assert.equal(afterLesson(plan, plan.at(-1), p.completed), second);
  assert.equal(afterLesson(plan, plan.at(-1), []), first);
  assert.equal(recommend(plan, { ...p, completed: ids(plan) }), first);
  assert.equal(afterLesson([first], first, [first.id]), first);
});
