// 期末版（網頁與 PDF）共用的內容與計算。
import { existsSync } from "node:fs";
import { path, read, data, scenes, esc, md } from "./lib.mjs";

export const TITLE = data.final.title;
export const [TITLE_A, TITLE_B] = TITLE.split("：");
export const { endings, max } = JSON.parse(read("content/endings.json"));
const compare = JSON.parse(read("content/compare.json"));
export const playtests = JSON.parse(read("content/playtests.json"));
const course = JSON.parse(read("content/course.json"));
export const courseTable = () => `<table class="table"><thead><tr><th scope="col">作品</th><th scope="col">課堂</th><th scope="col">對應的內容</th></tr></thead><tbody>${course
  .map((c) => `<tr><th scope="row">${esc(c.part)}</th><td data-th="課堂">${esc(c.lecture)}</td><td data-th="對應的內容">${esc(c.point)}</td></tr>`).join("")}</tbody></table>`;
export const playtestNotes = JSON.parse(read("content/playtest-notes.json"));
export const playtestTitle = playtests.length && playtests.every((t) => t.ai) ? "AI 模擬試玩" : "試玩紀錄";
export const author = JSON.parse(read("content/author.json"));
export const hasReflection = existsSync(path("content/final-reflection.md"));
export const reflection = hasReflection ? md("content/final-reflection.md") : "";
export const midReflection = md("content/reflection.md");
export const play = scenes.filter((s) => s.choices.length);
export const last = scenes.at(-1);

// 每幕的光；03:00 刻意最暗
export const LIGHT = { "scene-01": "phone", "scene-02": "deep", "scene-03": "overcast", "scene-04": "overcast", "scene-05": "lantern" };

// 還沒發生的事不寫：{{reflection}}、{{playtests}} 開頭的條目只在有真實內容時出現
export const statement = md("content/final-ai-statement.md")
  .replace(/<li>(?:<p>)?\{\{(\w+)\}\}([\s\S]*?)<\/li>/g, (_, key, rest) => ((key === "reflection" ? hasReflection : playtests.length) ? `<li>${rest}</li>` : ""));

export const endingOf = (choices) => endings.find((e) => play.reduce((n, s) => n + s.choices.find((c) => c.id === choices[s.id]).score, 0) >= e.min);
export const labelOf = (s, id) => s.choices.find((c) => c.id === id).label;
export const midtermEnding = endingOf(Object.fromEntries(play.map((s) => [s.id, s.midterm]))).title;
export const introTitles = { "平常的一天，": `${TITLE_A}：`, "不平常的 48 小時": TITLE_B, "期中創作": "期末創作" };
export const compareTable = () => `<table class="table"><thead><tr><th scope="col"><span class="visually-hidden">面向</span></th><th scope="col">期中</th><th scope="col">期末</th></tr></thead><tbody>${compare
  .map((c) => `<tr><th scope="row">${esc(c.aspect)}</th><td data-th="期中">${esc(c.midterm)}</td><td data-th="期末">${esc(c.final)}</td></tr>`).join("")}</tbody></table>`;
