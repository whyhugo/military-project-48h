// 期末互動版：從 content/ 產生 web/final.html（單檔）。
// 用法：node scripts/build-final.mjs
import { writeFileSync } from "node:fs";
import { path, scenes, embedImage } from "./lib.mjs";
import { webHtml } from "./final-web.mjs";

const images = [];
for (const s of scenes) images.push(await embedImage(s.image));
const html = webHtml(images);
writeFileSync(path("web/final.html"), html);
console.log(`✓ web/final.html ${(Buffer.byteLength(html) / 1024).toFixed(0)} KB`);
