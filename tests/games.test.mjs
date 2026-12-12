import test from "node:test";
import assert from "node:assert/strict";
import { vocabulary } from "../src/catalog.js";
import {
  ages,
  levels,
  changeTrack,
  newProfile,
  record,
  trackKey,
  reviewItems,
} from "../src/model.js";
import {
  gameModes,
  gameStages,
  mapState,
  stageResult,
  gameDeck,
  blankFor,
  choicesFor,
  memoryCards,
  knownMisses,
  scramble,
} from "../src/gameLogic.js";

const pool = vocabulary(0, 0);
const sample = pool.slice(0, 3);

test("每章六种玩法各出现一次，关卡连续，后续增加题量和选项", () => {
  const ids = gameModes.map((mode) => mode.id).sort();
  assert.equal(ids.length, 6);
  assert.equal(gameStages.length, 18);
  for (let chapter = 0; chapter < 3; chapter++) {
    const region = gameStages.filter((stage) => stage.chapter === chapter);
    assert.deepEqual(region.map((stage) => stage.id).sort(), ids);
    region.forEach((stage, i) => {
      assert.equal(stage.stageId, chapter * 6 + i + 1);
      if (chapter) {
        const prev = gameStages[stage.stageId - 7];
        assert.ok(stage.size > prev.size && stage.choices > prev.choices);
      }
    });
  }
});

test("所有年龄和水平的自由玩和关卡都能选出足够且清晰的题目", () => {
  for (const age of [-1, ...ages.keys()]) {
    for (const level of levels.keys()) {
      const words = vocabulary(age, level);
      for (const mode of [...gameModes, ...gameStages]) {
        const tag = [age, level, mode.id, mode.stageId].join("/");
        const deck = gameDeck(words, mode);
        assert.equal(deck.length, mode.size, tag);
        for (const key of mode.id === "order"
          ? ["example", "translation"]
          : ["en", "zh"]) {
          assert.equal(
            new Set(deck.map((w) => w[key].toLowerCase())).size,
            deck.length,
            tag,
          );
        }
        for (const word of deck) {
          if (mode.id === "spell") assert.match(word.en, /^[a-z]{2,13}$/i, tag);
          if (mode.id === "order") {
            const parts = word.example.trim().split(/\s+/);
            assert.ok(parts.length >= 2 && parts.length <= 12, tag);
          }
          if (mode.id === "cloze") {
            const { before, answer, after } = blankFor(word);
            assert.equal(before + answer + after, word.example, tag);
          }
          if (["treasure", "cloze"].includes(mode.id)) {
            const n = mode.choices || 3;
            const options = choicesFor(word, words, n);
            assert.equal(options.length, n, tag);
            assert.ok(options.includes(word), tag);
            assert.equal(new Set(options.map((w) => w.zh)).size, n, tag);
            assert.equal(
              new Set(options.map((w) => w.en.toLowerCase())).size,
              n,
              tag,
            );
          }
        }
      }
    }
  }
});

test("缺词题不会截取其他单词内部的字母，并保留整句大小写、标点和短语", () => {
  assert.equal(blankFor({ en: "cat", example: "A caterpillar!" }), null);
  assert.deepEqual(blankFor({ en: "hat", example: "That hat is mine." }), {
    before: "That ",
    answer: "hat",
    after: " is mine.",
  });
  assert.deepEqual(blankFor({ en: "let's go", example: "Let’s go home!" }), {
    before: "",
    answer: "Let’s go",
    after: " home!",
  });
  const repeated = ["e", "e", "s"];
  const tray = scramble(repeated);
  assert.notDeepEqual(tray, repeated);
  assert.deepEqual(tray.sort(), repeated);
});

test("翻牌生成双语卡片，首次未知翻牌不计失误，再次忘记搭档才记录", () => {
  const cards = memoryCards(sample);
  assert.equal(new Set(cards.map((c) => c.id)).size, sample.length * 2);
  const get = (id) => cards.find((c) => c.id === id);
  for (const word of sample) {
    assert.deepEqual(
      cards
        .filter((c) => c.word === word)
        .map((c) => c.side)
        .sort(),
      ["en", "zh"],
    );
  }
  assert.deepEqual(knownMisses(get(0), get(3), new Set()), []);
  assert.deepEqual(knownMisses(get(1), get(4), new Set([0, 3])), [sample[0]]);
  assert.deepEqual(knownMisses(get(1), get(0), new Set([0, 3])), []);
});

test("过关、重玩、切换分级与重载后只展示本档案该分级的最高星级", () => {
  let p = changeTrack(newProfile("第一位"), 0, 0);
  const map = (person) => mapState(person.gameMap[trackKey(person)]);
  const play = (person, mode, wrong) =>
    record(person, "games", stageResult(mode, sample, new Set(wrong)));
  assert.equal(map(p).next.stageId, 1);
  p = play(p, gameStages[0], sample);
  assert.equal(map(p).stars, 1);
  assert.equal(map(p).next.stageId, 2);
  assert.equal(reviewItems(p, sample).length, 3);
  p = play(p, gameStages[0], [sample[0]]);
  assert.equal(map(p).stars, 2);
  p = play(p, gameStages[0], []);
  p = play(p, gameStages[0], sample);
  assert.equal(map(p).stars, 3);
  assert.equal(map(p).completed, 1);
  assert.equal(map(changeTrack(p, 1, 0)).completed, 0);
  assert.equal(map(changeTrack(p, 0, 1)).completed, 0);
  assert.equal(map(changeTrack(newProfile("第二位"), 0, 0)).completed, 0);
  assert.equal(map(JSON.parse(JSON.stringify(p))).stars, 3);
  for (const mode of gameModes) {
    const result = stageResult(mode, sample, new Set());
    assert.ok(!("stageId" in result) && !("stageStars" in result));
    p = record(p, "games", result);
    assert.equal(map(p).completed, 1);
  }
  for (const stage of gameStages.slice(1)) {
    assert.equal(map(p).next.stageId, stage.stageId);
    p = play(p, stage, []);
  }
  assert.equal(map(p).next, undefined);
  assert.equal(map(p).stars, 54);
  assert.equal(map(p).completed, 18);
  assert.equal(mapState({ 1: 2, 3: 3 }).next.stageId, 2);
});
