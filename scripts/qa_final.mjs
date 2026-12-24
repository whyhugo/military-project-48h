// 期末互動版檢查：所有選擇組合都有結局；斷網下實際玩過高、中、低三條路線與混合路線。
import { existsSync, readFileSync } from "node:fs";
import puppeteer from "puppeteer-core";

const root = new URL("..", import.meta.url);
const json = (p) => JSON.parse(readFileSync(new URL(p, root), "utf8"));
const play = json("content/scenes.json").scenes.filter((s) => s.choices.length);
const { endings } = json("content/endings.json");
const errors = [];
const expect = (ok, msg) => { if (!ok) errors.push(msg); };

// 3^5 = 243 種組合
const tally = Object.fromEntries(endings.map((e) => [e.id, 0]));
const walk = (i, score) => {
  if (i < play.length) return play[i].choices.forEach((c) => walk(i + 1, score + c.score));
  tally[endings.find((e) => score >= e.min).id]++;
};
walk(0, 0);
expect(Object.values(tally).every((n) => n > 0), `有走不到的結局：${JSON.stringify(tally)}`);

const chrome = [process.env.CHROME_PATH, "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome", "/usr/bin/google-chrome"].find((p) => p && existsSync(p));
const browser = await puppeteer.launch({ executablePath: chrome, headless: true, args: process.env.CI ? ["--no-sandbox"] : [] });
const by = (score) => play.map((s) => s.choices.find((c) => c.score === score).id);
const routes = [
  { name: "桌機・全高分", w: 1440, h: 900, ids: by(2), ending: "從容應對", echoes: 2 },
  { name: "手機・全中間", w: 375, h: 812, mobile: true, ids: by(1), ending: "勉強度過", echoes: 0 },
  { name: "桌機・全低分", w: 1280, h: 800, ids: by(0), ending: "手忙腳亂", echoes: 0 },
  { name: "桌機・有轉場動畫", w: 1440, h: 900, ids: play.map((s) => s.midterm), ending: "手忙腳亂", echoes: 0, motion: true, same: 5 },
];
// 各路線互不相依，分頁同時跑
await Promise.all(routes.map(async (r) => {
  const ctx = await browser.createBrowserContext();
  const page = await ctx.newPage();
  page.on("pageerror", (e) => errors.push(`${r.name}：JS 錯誤 ${e.message}`));
  await page.setRequestInterception(true);
  page.on("request", (q) => (/^https?:/.test(q.url()) ? q.abort() : q.continue()));
  await page.setViewport({ width: r.w, height: r.h, isMobile: !!r.mobile, hasTouch: !!r.mobile });
  if (!r.motion) await page.emulateMediaFeatures([{ name: "prefers-reduced-motion", value: "reduce" }]);
  await page.goto(new URL("web/final.html", root).href, { waitUntil: "load" });
  if (r.motion) {
    expect(await page.$("html.intro-open"), `${r.name}：開場沒有播放`);
    await page.evaluate(() => document.getElementById("intro-skip").click());
    await page.waitForSelector("html:not(.intro-open)", { timeout: 5000 });
  }
  await page.evaluate(() => document.querySelector(".step.is-active [data-next]").click());
  let echoes = 0;
  for (const [i, s] of play.entries()) {
    await page.waitForSelector(`.step.is-active[data-scene="${s.id}"]`, { timeout: 8000 });
    const res = await page.evaluate((id) => {
      const step = document.querySelector(".step.is-active");
      const before = getComputedStyle(step.querySelector(".result")).display;
      step.querySelector(`li[data-id="${id}"] button`).click();
      const vis = (sel) => [...step.querySelectorAll(sel)].filter((e) => e.offsetParent);
      return { before, outcomes: vis(".outcome").map((o) => o.dataset.for), left: vis(".choices li").length, guide: vis(".guide").length, echo: vis(".echo").length, overflow: document.documentElement.scrollWidth > innerWidth };
    }, r.ids[i]);
    expect(res.before === "none", `${r.name} ${s.id}：選擇前就看得到後果`);
    expect(res.outcomes.join() === r.ids[i] && res.left === 1 && res.guide === 1, `${r.name} ${s.id}：選擇後畫面不對 ${JSON.stringify(res)}`);
    expect(!res.overflow, `${r.name} ${s.id}：橫向捲動`);
    echoes += res.echo;
    // 轉場進行中再點會被忽略，等到換幕為止
    await page.waitForFunction((id) => { const n = document.querySelector(`.step.is-active[data-scene="${id}"] .next`); if (n) n.click(); return !document.querySelector(`.step.is-active[data-scene="${id}"]`); }, { timeout: 8000, polling: 200 }, s.id);
  }
  await page.waitForSelector('.step.is-active[data-step="ending"]', { timeout: 8000 });
  const end = await page.evaluate(() => {
    const step = document.querySelector(".step.is-active");
    const shown = [...step.querySelectorAll(".ending")].filter((e) => e.offsetParent);
    step.querySelector("[data-copy]").click();
    return { titles: shown.map((e) => e.querySelector("h3").textContent), same: step.querySelector(".recap__same").textContent, copy: step.querySelector(".copybox").value, overflow: document.documentElement.scrollWidth > innerWidth, clock: document.querySelector(".rail__clock").textContent };
  });
  expect(end.titles.join() === r.ending, `${r.name}：結局應為${r.ending}，實際 ${end.titles}`);
  expect(echoes === r.echoes, `${r.name}：前後呼應應有 ${r.echoes} 處，實際 ${echoes}`);
  expect(end.clock === "48:00" && !end.overflow, `${r.name}：結局頁時鐘 ${end.clock}、橫向捲動 ${end.overflow}`);
  expect(end.copy.includes(`結局：${r.ending}`) && play.every((s, i) => end.copy.includes(s.choices.find((c) => c.id === r.ids[i]).label)), `${r.name}：複製的結果不完整`);
  if (r.same) expect(end.same.includes(`${r.same} 次`), `${r.name}：與期中版的比較不對：${end.same}`);
  if (!r.motion) {
    await page.evaluate(() => document.querySelector(".step.is-active [data-restart]").click());
    const again = await page.evaluate(() => ({ id: document.querySelector(".step.is-active").dataset.scene, answered: document.querySelectorAll(".is-answered, .is-picked, .is-shown, .choice:disabled").length }));
    expect(again.id === play[0].id && again.answered === 0, `${r.name}：再選一次沒有清空 ${JSON.stringify(again)}`);
  }
  await ctx.close();
}));

// 沒有 JS 也讀得到
const plain = await browser.newPage();
await plain.setJavaScriptEnabled(false);
await plain.goto(new URL("web/final.html", root).href, { waitUntil: "load" });
const text = await plain.$eval("main", (el) => el.innerText);
expect(play.every((s) => s.choices.every((c) => text.includes(c.outcome))) && endings.every((e) => text.includes(e.text)), "關閉 JS 時缺少後果或結局");
await browser.close();

if (errors.length) { console.error(errors.map((e) => `✗ ${e}`).join("\n")); process.exit(1); }
console.log(`✓ 期末互動版：243 種選擇都有結局（${endings.map((e) => `${e.title} ${tally[e.id]}`).join("、")}）；4 條路線斷網試玩通過；關閉 JS 仍可閱讀`);
process.exit(0); // 高負載時 puppeteer 偶爾留下未關的連線，明確結束以免 CI 卡住
