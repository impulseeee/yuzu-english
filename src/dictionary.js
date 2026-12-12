// The URL contains only a shard number or a fixed tag. Never send search text or profile data.
const files = new Map();
async function read(name) {
  if (files.has(name)) return files.get(name);
  const res = await fetch("./lexicon-v1/" + name + ".json");
  if (!res.ok) throw new Error("Dictionary unavailable");
  const data = await res.json();
  if (files.size >= 10) files.delete(files.keys().next().value);
  files.set(name, data);
  return data;
}
export const exams = {
  zk: "中考",
  gk: "高考",
  cet4: "四级",
  cet6: "六级",
  ky: "考研",
  ielts: "雅思",
  toefl: "托福",
  gre: "GRE",
};
const key = (s) =>
  s.toLowerCase().replaceAll("’", "'").trim().replace(/\s+/g, " ");
export const dictionaryInfo = () => read("index");
const decode = ([en, zh, ipa, tags]) => ({
  en,
  zh,
  ipa: ipa ? "/" + ipa + "/" : "",
  tags,
});
export const pageSize = 10;
export async function lookup(query, exam, offset) {
  if (exams[exam]) {
    const deck = await read(exam);
    return {
      all: () => deck.map(decode),
      items: deck.slice(offset, offset + pageSize).map(decode),
      more: offset + pageSize < deck.length,
      total: deck.length,
    };
  }
  const prefix = key(query);
  if (!prefix) return { items: [], more: false };
  const { ranges } = await dictionaryInfo();
  const items = [];
  let skip = offset;
  for (const [i, [first, last]] of ranges.entries()) {
    if (last < prefix) continue;
    if (first > prefix + "\uffff") break;
    if (first.startsWith(prefix) && last.startsWith(prefix) && skip >= 768) {
      skip -= 768;
      continue;
    }
    for (const line of await read(i)) {
      if (!key(line[0]).startsWith(prefix)) continue;
      if (skip) {
        skip--;
        continue;
      }
      if (items.length === pageSize) return { items, more: true };
      items.push(decode(line));
    }
  }
  return { items, more: false };
}
