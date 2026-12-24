// 期中手冊（build.mjs）與期末互動版（build-final.mjs）共用的工具：讀檔、圖示、圖片、開場動畫。
import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import { marked } from "marked";
import sharp from "sharp";

const require = createRequire(import.meta.url);
export const root = new URL("..", import.meta.url);
export const path = (p) => new URL(p, root);
export const read = (p) => readFileSync(path(p), "utf8");
export const readPkg = (p) => readFileSync(require.resolve(p), "utf8");

export const data = JSON.parse(read("content/scenes.json"));
// 網頁版的正式網址（Cloudflare Workers），PDF 用它導向互動版
export const SITE = JSON.parse(read("package.json")).homepage;
export const siteLabel = SITE.replace(/^https?:\/\//, "").replace(/\/$/, "");
// 原始碼（GitHub repo）
export const REPO = JSON.parse(read("package.json")).repository.url;
export const repoLabel = REPO.replace(/^https?:\/\//, "");
export const scenes = data.scenes;

// 每幕的光與構圖：地色、光源跟著劇情走，圖的大小與位置跟著光變
export const STAGE = {
  "scene-01": { light: "phone", layout: "inset-right" },  // 00:00 手機螢幕的冷光
  "scene-02": { light: "deep", layout: "side" },          // 03:00 最暗的時刻，圖退到黑暗裡
  "scene-03": { light: "overcast", layout: "wide" },      // 08:00 陰天清晨
  "scene-04": { light: "overcast", layout: "inset-left" }, // 14:00 陰天午後
  "scene-05": { light: "lantern", layout: "wide" },       // 20:00 露營燈
  "scene-06": { light: "dawn", layout: "bleed" },         // 48:00 燈亮了
};

export const esc = (s) => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
export const hourOf = (t) => Number(t.split(":")[0]) + Number(t.split(":")[1]) / 60;

// 連結文字的最後兩個字和外部連結圖示綁在一起，避免圖示單獨換行
export const linkText = (title) => {
  const chars = [...title];
  return `${esc(chars.slice(0, -2).join(""))}<span class="nowrap">${esc(chars.slice(-2).join(""))}${icon("external-link")}</span>`;
};

// Lucide 圖示，內嵌為 SVG
export function icon(name) {
  const svg = readPkg(`lucide-static/icons/${name}.svg`)
    .replace(/<!--[\s\S]*?-->/g, "")
    .replace(/\s(width|height)="24"/g, "")
    .replace(/class="[^"]*"/, `class="icon icon-${name}"`)
    .replace("<svg", '<svg aria-hidden="true" focusable="false"');
  return svg.trim().replace(/\n\s*/g, "");
}

// 水彩圖四周的白色紙邊：找出畫面實際上色的範圍，再往內裁掉不規則的毛邊，
// 讓 6 張圖都是乾淨的矩形（第 3 幕本來就沒有紙邊）。
export async function cropPaperMargin(input) {
  const { data, info } = await sharp(input).removeAlpha().raw().toBuffer({ resolveWithObject: true });
  const { width: w, height: h } = info;
  const light = (x, y) => {
    const i = (y * w + x) * 3;
    const r = data[i], g = data[i + 1], b = data[i + 2];
    return r > 225 && g > 220 && b > 205;
  };
  const colLight = (x) => { let n = 0; for (let y = 0; y < h; y += 4) n += light(x, y); return n / Math.ceil(h / 4); };
  const rowLight = (y) => { let n = 0; for (let x = 0; x < w; x += 4) n += light(x, y); return n / Math.ceil(w / 4); };
  let left = 0, right = w - 1, top = 0, bottom = h - 1;
  while (left < w / 4 && colLight(left) > 0.35) left++;
  while (right > (w * 3) / 4 && colLight(right) > 0.35) right--;
  while (top < h / 4 && rowLight(top) > 0.35) top++;
  while (bottom > (h * 3) / 4 && rowLight(bottom) > 0.35) bottom--;
  const hadMargin = left + (w - 1 - right) + top + (h - 1 - bottom) > 8;
  // 毛邊大約深入 2%，再往內裁一點
  const inset = hadMargin ? Math.round(w * 0.022) : 0;
  const box = { left: left + inset, top: top + inset, width: right - left + 1 - inset * 2, height: bottom - top + 1 - inset * 2 };
  const plate = sharp(input).extract(box).resize(1920, 1072, { fit: "cover" });
  const buffer = await plate.clone().webp({ quality: 80 }).toBuffer();
  // PDF 用 JPEG：Chrome 會原樣嵌入 JPEG，WebP 則會被轉成無損格式，檔案大很多
  const jpeg = await plate.clone().jpeg({ quality: 84, mozjpeg: true }).toBuffer();
  return { buffer, jpeg, cropped: hadMargin };
}

// 圖片：去掉紙邊、統一成 1920 × 1072 的 WebP 後以 base64 內嵌
export async function embedImage(file) {
  const { buffer, jpeg, cropped } = await cropPaperMargin(readFileSync(path(file)));
  return { src: `data:image/webp;base64,${buffer.toString("base64")}`, printSrc: `data:image/jpeg;base64,${jpeg.toString("base64")}`, bytes: buffer.length, cropped };
}

// 開場 SVG：把它內部的 class、id、keyframes 加上前綴，避免和頁面樣式互相干擾
// titles 可替換片名三行文字（期末版沿用同一支動畫）
export function introSvg(titles = {}) {
  let svg = read("motion/intro.svg");
  for (const [from, to] of Object.entries(titles)) svg = svg.replaceAll(from, to);
  const classes = ["sky", "flash", "hero", "halo", "nosvc", "t1", "t2", "t3", "ui"];
  const frames = ["flick", "cut", "dim", "flash", "fadein", "appear", "pulse", "bar"];
  for (const k of frames) svg = svg.replace(new RegExp(`(@keyframes |animation:)${k}\\b`, "g"), `$1iv-k-${k}`);
  for (const c of classes) svg = svg.replace(new RegExp(`\\.${c}\\{`, "g"), `.iv-${c}{`);
  svg = svg.replace(/class="([^"]+)"/g, (_, list) => `class="${list.split(/\s+/).map((c) => (classes.includes(c) ? `iv-${c}` : c)).join(" ")}"`);
  for (const id of ["glow", "sky"]) {
    svg = svg.replace(new RegExp(`id="${id}"`, "g"), `id="iv-${id}"`).replace(new RegExp(`url\\(#${id}\\)`, "g"), `url(#iv-${id})`);
  }
  svg = svg.replace(/\btext\{/g, "#intro-svg text{").replace(/\.iv-ui\{/g, "#intro-svg .iv-ui{");
  svg = svg.replace(/font-family:"Noto Serif TC"[^}]*\}/, "font-family:var(--font-display)}").replace(/font-family:"Noto Sans TC"[^}]*\}/, "font-family:var(--font-body)}");
  svg = svg.replace(/^<\?xml[^>]*>\s*/, "").replace("<svg ", '<svg id="intro-svg" ');
  return svg;
}

// Markdown 轉 HTML：去掉檔案自己的 H1，其餘標題降一級，接在段落的 H2 之下
export const md = (p) => marked.parse(read(p).replace(/^#\s.*\n/, "").trim())
  .replace(/<(\/?)h([2-5])>/g, (_, slash, n) => `<${slash}h${Number(n) + 1}>`)
  .replace(/<!--[\s\S]*?-->\s*/g, "");

// 參考資料：合併各幕引用的來源
export function collectSources() {
  const map = new Map();
  scenes.forEach((s, i) => {
    for (const src of s.sources) {
      if (!map.has(src.url)) map.set(src.url, { ...src, uses: [] });
      map.get(src.url).uses.push({ n: i + 1, pages: src.pages });
    }
  });
  return [...map.values()];
}
