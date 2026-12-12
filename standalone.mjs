import fs from "node:fs";
const read = (f) => fs.readFileSync("dist/" + f, "utf8");
const uri = (n, mime) =>
  "data:" + mime + ";base64," + fs.readFileSync("dist/" + n).toString("base64");
const names = fs.readdirSync("dist/assets");
const asset = (type) => "assets/" + names.find((n) => n.endsWith(type));
let css = read(asset(".css")).replace(
  /url\([^)]*\.woff2["']?\)/g,
  "url(" + uri(asset(".woff2"), "font/woff2") + ")",
);
const files = fs.readdirSync("dist/art");
const art = Object.fromEntries(
  files.map((name) => ["./art/" + name, uri("art/" + name, "image/webp")]),
);
const js = read(asset(".js")).replace(/<\/script/gi, "<\\/script");
const setup = "window.yuzuImages=" + JSON.stringify(art) + ";";
let html = read("index.html")
  .replace(/<link rel="(?:apple-touch-icon|manifest)"[^>]*>/g, "")
  .replace("./art/yuzu.webp", art["./art/yuzu.webp"])
  .replace(/<link rel="stylesheet"[^>]*>/, () => "<style>" + css + "</style>")
  .replace(
    /<script type="module"[^>]*><\/script>/,
    () => '<script type="module">' + setup + js + "</script>",
  );
fs.mkdirSync("offline", { recursive: true });
fs.writeFileSync("offline/柚子英语.html", html);
