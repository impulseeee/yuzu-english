// Within each chapter, start with recognition and finish with production.
// Stage numbers are persisted. Add future chapters after the existing ones.
export const gameModes = [
  {
    id: "match",
    title: "单词碰碰乐",
    label: "单词配对",
    goal: "找到意思相同的中英文卡片。",
    action: "开始配对",
    size: 5,
  },
  {
    id: "spell",
    title: "字母拼拼乐",
    label: "字母拼词",
    goal: "听一听，把字母拼成单词。",
    action: "开始拼词",
    size: 4,
  },
  {
    id: "order",
    title: "句子小工坊",
    label: "句子排序",
    goal: "按例句顺序，拼出完整的句子。",
    action: "开始组句",
    size: 3,
  },
  {
    id: "memory",
    title: "记忆翻翻乐",
    label: "记忆翻牌",
    goal: "记住位置，翻出中英文搭档。",
    action: "开始翻牌",
    size: 4,
  },
  {
    id: "treasure",
    title: "听音寻宝",
    label: "听音寻宝",
    goal: "听单词或看文字，打开宝箱。",
    action: "开始寻宝",
    size: 5,
  },
  {
    id: "cloze",
    title: "例句小侦探",
    label: "例句填空",
    goal: "读懂线索，找出消失的词。",
    action: "开始填空",
    size: 4,
  },
];

export const chapters = [
  { name: "晨光草地", art: "sun", description: "短词短句，轻松热身" },
  { name: "回声海湾", art: "listen", description: "更多选项，练练记忆" },
  { name: "星光之巅", art: "star", description: "长词长句，挑战自己" },
];

const path = ["match", "treasure", "memory", "spell", "cloze", "order"];
const lengths = [
  [3, 3, 3, 2, 2, 2],
  [4, 4, 4, 3, 3, 3],
  [5, 5, 5, 4, 4, 4],
];
export const gameStages = lengths.flatMap((sizes, chapter) =>
  sizes.map((size, index) => ({
    ...gameModes.find((m) => m.id === path[index]),
    stageId: chapter * path.length + index + 1,
    chapter,
    size,
    choices: chapter + 2,
  })),
);

export function mapState(progress = {}) {
  const best = gameStages.map(({ stageId }) => {
    const n = progress[stageId];
    return Number.isInteger(n) && n > 0 && n <= 3 ? n : 0;
  });
  const index = best.indexOf(0);
  const completed = index < 0 ? best.length : index;
  return {
    best,
    completed,
    next: gameStages[completed],
    stars: best.slice(0, completed).reduce((a, b) => a + b, 0),
  };
}

export function stageResult(mode, words, mistakes) {
  const wrong = words.filter((w) => mistakes.has(w));
  const total = words.length;
  const right = total - wrong.length;
  const stars = 3 + Math.round((5 * right) / total);
  const result = { words, wrong, total, right, stars };
  if (mode.stageId) {
    result.stageId = mode.stageId;
    result.stageStars = right === total ? 3 : 2 * right >= total ? 2 : 1;
  }
  return result;
}

export function shuffle(items) {
  const list = [...items];
  for (let i = list.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [list[i], list[j]] = [list[j], list[i]];
  }
  return list;
}

export function scramble(items) {
  const result = shuffle(items);
  if (result.every((x, i) => x === items[i])) result.push(result.shift());
  return result;
}

const canonical = (text) => text.toLowerCase().replace(/[\p{P}\s]/gu, "");
const apostrophes = (s) => s.replace(/[‘’]/g, "'").toLowerCase();

// A prefix inside a longer word (e.g. "cat" in "caterpillar") is not a blank.
export function blankFor(word) {
  const sentence = word.example || "";
  const original = apostrophes(sentence);
  const term = apostrophes(word.en.trim());
  if (!term) return null;
  for (
    let i = original.indexOf(term);
    i !== -1;
    i = original.indexOf(term, i + 1)
  ) {
    const end = i + term.length;
    if (
      /[a-z0-9]/.test(original[i - 1] || "") ||
      /[a-z0-9]/.test(original[end] || "")
    )
      continue;
    return {
      before: sentence.slice(0, i),
      answer: sentence.slice(i, end),
      after: sentence.slice(end),
    };
  }
  return null;
}

export const hasExample = (word) =>
  Boolean(word.example?.trim() && word.translation?.trim());

export function gameDeck(pool, mode, custom) {
  const personal = !mode.stageId && Array.isArray(custom);
  const sentence = mode.id === "order" || mode.id === "cloze";
  const seen = new Set();
  const candidates = [];
  function eligible(w) {
    if (!w.en?.trim() || !w.zh?.trim() || (sentence && !hasExample(w)))
      return false;
    const fields =
      mode.id === "order" ? [w.example, w.translation] : [w.en, w.zh];
    if (
      mode.id === "order" &&
      !/^[^\s]+(?:\s+[^\s]+){1,11}$/.test(w.example.trim())
    )
      return false;
    if (mode.id === "spell" && !/^[a-z]{2,13}$/i.test(w.en)) return false;
    if (mode.id === "cloze" && !blankFor(w)) return false;
    const keys = fields.map(canonical);
    if (keys.some((k) => !k || seen.has(k))) return false;
    keys.forEach((k) => seen.add(k));
    return true;
  }
  // Try the learner's selection first. Keep the same duplicate checks when
  // topping up from the graded pool, which may also include personal words.
  function draw(source) {
    for (const w of shuffle(source)) {
      if (!eligible(w)) continue;
      candidates.push(w);
      if (!mode.stageId && candidates.length === mode.size) break;
    }
  }
  if (personal) draw(custom);
  if (candidates.length < mode.size)
    draw(personal ? pool.filter((w) => !w.personal) : pool);
  if (mode.stageId) {
    const length = (w) => (sentence ? w.example.length : w.en.length);
    const span = Math.min(
      candidates.length,
      Math.max(mode.size, Math.ceil(candidates.length / 2)),
    );
    const start = Math.floor(((candidates.length - span) * mode.chapter) / 2);
    candidates.sort((a, b) => length(a) - length(b));
    return shuffle(candidates.slice(start, start + span)).slice(0, mode.size);
  }
  return personal ? shuffle(candidates) : candidates;
}

export function choicesFor(word, pool, count = 3, sentence = false) {
  const keysFor = (w) =>
    (sentence ? [w.example, w.translation] : [w.en, w.zh]).map(canonical);
  const seen = new Set(keysFor(word));
  const choices = [word];
  for (const w of shuffle(pool)) {
    if (choices.length >= count) break;
    if (!w.zh || !w.en || (sentence && !hasExample(w))) continue;
    const keys = keysFor(w);
    if (keys.some((k) => !k || seen.has(k))) continue;
    keys.forEach((k) => seen.add(k));
    choices.push(w);
  }
  return shuffle(choices);
}

export function memoryCards(words) {
  return shuffle(
    words.flatMap((word, i) => [
      { word, side: "en", id: i * 2 },
      { word, side: "zh", id: i * 2 + 1 },
    ]),
  );
}

// A blind first flip is exploration. Only count missed pairs already seen.
export function knownMisses(first, second, seen) {
  if (first.word === second.word) return [];
  return [first, second]
    .filter((card) => seen.has(card.id ^ 1))
    .map((card) => card.word);
}
