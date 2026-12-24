// 期末互動版：從 content/ 產生 web/final.html（單檔）與期末 PDF 的版面。
// 用法：node scripts/build-final.mjs
// 學號與系所可放在 content/author.local.json（不進版控），只會出現在 output/private/ 的繳交用 PDF。
import { writeFileSync, existsSync, mkdirSync } from "node:fs";
import QRCode from "qrcode";
import { path, read, scenes, SITE, embedImage } from "./lib.mjs";
import { author, hasReflection, playtests } from "./final-data.mjs";
import { webHtml } from "./final-web.mjs";
import { printHtml } from "./final-pdf.mjs";

const local = existsSync(path("content/author.local.json")) ? JSON.parse(read("content/author.local.json")) : {};

const images = [];
for (const s of scenes) images.push(await embedImage(s.image));
const html = webHtml(images);
writeFileSync(path("web/final.html"), html);
console.log(`✓ web/final.html ${(Buffer.byteLength(html) / 1024).toFixed(0)} KB`);

const qr = await QRCode.toString(SITE, { type: "svg", margin: 0, errorCorrectionLevel: "M", color: { dark: "#1F2A44", light: "#F5EFE6" } });
mkdirSync(path(".cache/print"), { recursive: true });
writeFileSync(path(".cache/print/final.html"), printHtml(images, qr, { showId: false }));
writeFileSync(path(".cache/print/final-submit.html"), printHtml(images, qr, { showId: true, studentId: local.studentId, department: local.department }));

const todo = [];
if (!hasReflection) todo.push("期末反思 content/final-reflection.md");
if (playtests.length < 3) todo.push(`試玩紀錄 content/playtests.json（目前 ${playtests.length}／3 人）`);
if (!local.studentId) todo.push("學號 content/author.local.json");
if (!local.department && !author.department) todo.push("系所 content/author.local.json");
console.log(todo.length ? `待補：\n${todo.map((t) => `  - ${t}`).join("\n")}` : "✓ 個人內容都齊了");
