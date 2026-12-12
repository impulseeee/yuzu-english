import young from "./packYoung.js";
import life from "./packLife.js";

export const packs = [...young, ...life].map((block) => {
  const [header, ...rows] = block
    .trim()
    .split("\n")
    .map((row) => row.trim().split("|"));
  const [code, icon, title] = header;
  return {
    id: "pack-" + code,
    pack: true,
    age: Number(code[1]),
    level: "abcde".indexOf(code[0]),
    icon,
    title,
    words: rows.map(([en, zh, sound, example, translation]) => ({
      en,
      zh,
      ipa: "/" + sound + "/",
      example,
      translation,
    })),
  };
});
