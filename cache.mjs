import fs from "node:fs";
import { createHash } from "node:crypto";
const names = fs
  .readdirSync("dist", { recursive: true })
  .filter((n) => fs.statSync("dist/" + n).isFile() && n !== "sw.js");
const hash = createHash("sha256");
for (const n of names.sort())
  hash.update(n).update(fs.readFileSync("dist/" + n));
const version = hash.digest("hex").slice(0, 14);
fs.writeFileSync(
  "dist/sw.js",
  `const prefix='yuzu-en-'+self.registration.scope+'-'
const key=prefix+'${version}'
const assets=${JSON.stringify(["./", ...names.map((name) => "./" + name)])}
self.addEventListener('install',e=>e.waitUntil((async()=>{
 const c=await caches.open(key)
 await c.addAll(assets.map(path=>new Request(path,{cache:'reload'})))
 await self.skipWaiting()
})()))
self.addEventListener('activate',e=>e.waitUntil((async()=>{
 for(const name of await caches.keys())if(name.startsWith(prefix)&&name!==key)await caches.delete(name)
 await self.clients.claim()
})()))
self.addEventListener('fetch',e=>{
 if(e.request.method!=='GET'||!e.request.url.startsWith(self.registration.scope))return
 e.respondWith((async()=>{
   const c=await caches.open(key)
   const hit=await c.match(e.request,{ignoreSearch:true})
   return hit||fetch(e.request)
 })())
})`,
);
