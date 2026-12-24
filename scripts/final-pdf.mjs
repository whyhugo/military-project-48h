// 期末 PDF 的版面（A4 橫式）。identity.showId 為真時是繳交用草稿：印學號，並標出待補的地方。
import { read, SITE, siteLabel, REPO, repoLabel, esc, linkText, icon, introSvg, collectSources } from "./lib.mjs";
import { TITLE, LIGHT, endings, max, playtests, playtestNotes, playtestTitle, author, hasReflection, reflection, midReflection, play, last, statement, endingOf, labelOf, midtermEnding, introTitles, compareTable, courseTable } from "./final-data.mjs";

const byId = Object.fromEntries(endings.map((e) => [e.id, e]));

export function printHtml(images, qr, identity) {
  const refs = collectSources();
  const sheets = [];
  const add = (cls, light, body) => sheets.push({ cls, light, body });
  const missing = (what) => `<p class="missing">待補：${what}</p>`;
  const webCard = (note) => `<a class="web-card" href="${esc(SITE)}"><span class="web-card__qr" aria-hidden="true">${qr}</span><span class="web-card__text"><strong>掃描或點選，自己選一次</strong><span>${note}</span><span class="web-card__url">${esc(siteLabel)}</span></span></a>`;

  // 繳交草稿會標出待補的頁；公開版直接略過還沒有內容的頁
  if (hasReflection || identity.showId) add("sheet--closing sheet--reflection", "day", `<h2>期末反思</h2><div class="prose">${reflection || missing("期末反思（content/final-reflection.md）")}</div>`);
  add("sheet--closing", "day", `<h2>和課程的連結</h2><div>${courseTable()}</div>`);
  if (playtests.length || identity.showId) add("sheet--closing", "day", `<h2>${playtestTitle}</h2><div>${playtests.length ? playtestTable() : missing("3 人試玩紀錄（content/playtests.json）")}</div>`);
  add("sheet--closing", "day", `<h2>從期中到期末</h2><div>${compareTable()}</div>`);
  play.forEach((s, i) => add("sheet--choice", LIGHT[s.id], `
    <div>
      <header class="s-head"><time>${esc(s.time)}</time><h2>${esc(s.title)}</h2></header>
      <figure><img src="${images[i].printSrc}" alt="${esc(s.image_alt)}"><span class="ai-tag">AI 生成</span></figure>
      <p class="situation">${esc(s.situation)}</p>
      <div class="note"><h3>${icon("lightbulb")}指引怎麼說</h3><p>${esc(s.guide.text)}</p><small>國防部《全民安全指引》${esc(s.guide.pages)}</small></div>
    </div>
    <div>
      <h3 class="question">${esc(s.question)}</h3>
      <ol class="options">${s.choices.map((c) => `<li><strong>${icon(c.icon)}${esc(c.label)}</strong><p>${esc(c.outcome)}</p>${c.echo ? `<p class="echo">如果前面選了「${esc(play.flatMap((x) => x.choices).find((x) => x.id === c.echo.when).label)}」：${esc(c.echo.text)}</p>` : ""}</li>`).join("")}</ol>
      <p class="mine"><b>期中版的我選了「${esc(labelOf(s, s.midterm))}」。</b>${esc(s.midterm_why)}</p>
    </div>`));
  add("sheet--endings", "dawn", `<header class="s-head"><time>${esc(last.time)}</time><h2>三種結局</h2></header>
    <div class="endings">${endings.map((e) => `<article><h3>${esc(e.title)}</h3><p>${esc(e.text)}</p><h4>現在就能做的三件事</h4><ol>${e.next_steps.map((n) => `<li>${esc(n.text)}${n.pages ? `<small>指引 ${esc(n.pages)}</small>` : ""}</li>`).join("")}</ol></article>`).join("")}</div>
    <p class="scoring">五次選擇各記 0 到 2 分，滿分 ${max} 分：${byId.calm.min} 分以上是從容應對，${byId.barely.min} 到 ${byId.calm.min - 1} 分是勉強度過，其餘是手忙腳亂。遊戲裡不顯示分數，因為重點是每次選擇之後的對照。把期中版主角的五個選擇放進來算，他走到的結局是「${esc(midtermEnding)}」。</p>`);
  add("sheet--closing", "day", `<h2>期中反思</h2><div class="prose">${midReflection}</div>`);
  add("sheet--closing sheet--statement", "day", `<h2>AI 使用聲明</h2><div class="prose">${statement}</div>`);
  add("sheet--closing", "day", `<h2>參考資料</h2><div><ol class="refs">${refs.map((r) => `<li><a href="${esc(r.url)}">${linkText(r.title)}</a><small>${esc(r.url)}</small></li>`).join("")}</ol>
    <div class="colophon"><strong>本作品圖像由 AI 生成，情境為虛構。</strong><span>圖像：Google Gemini；文字協作：Claude。字體 Noto Serif TC、Noto Sans TC（SIL Open Font License），圖示 Lucide。原始碼：<a href="${esc(REPO)}">${esc(repoLabel)}</a></span></div>${webCard("五次選擇、三種結局")}</div>`);

  const total = sheets.length + 1;
  const row = (k, v) => `<div><dt>${k}</dt><dd>${v}</dd></div>`;
  const dept = identity.department || author.department;
  const css = ["web/src/tokens.css", "web/src/print.css", "web/src/final-print.css"].map(read).join("\n");
  return `<!doctype html>
<html lang="zh-Hant-TW"><head><meta charset="utf-8"><title>${esc(TITLE)}</title>
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Noto+Sans+TC:wght@400;700&family=Noto+Serif+TC:wght@700&display=block">
<style>${css}</style></head><body>
<section class="sheet sheet--cover sheet--cover-final" data-light="dusk">
  <div class="cover-art">${introSvg(introTitles)}</div>
  <div class="cover-meta">
    <dl class="identity">
      ${row("姓名", esc(author.name))}${identity.showId ? row("學號", identity.studentId ? esc(identity.studentId) : missing("學號")) : ""}${row("系所", dept ? `${esc(author.school)} ${esc(dept)}` : identity.showId ? `${esc(author.school)} ${missing("系所")}` : esc(author.school))}${row("報告主題", esc(TITLE))}
    </dl>
    ${webCard("五次選擇、三種結局")}
  </div>
</section>
${sheets.map((s, i) => `<section class="sheet ${s.cls}" data-light="${s.light}"><div class="body">${s.body}</div><footer class="folio"><span>${esc(author.name)}，全民國防導論期末作業</span><a href="${esc(SITE)}">互動版 ${esc(siteLabel)}</a><span class="folio__n">${i + 2} / ${total}</span></footer></section>`).join("\n")}
</body></html>`;
}

const playtestTable = () => `<p class="pt-intro">${esc(playtestNotes.intro)}</p><table class="table"><thead><tr><th>試玩者</th>${play.map((s) => `<th>${esc(s.time)}</th>`).join("")}<th>結局</th></tr></thead><tbody>${playtests
  .map((t) => `<tr><th>${esc(t.who)}</th>${play.map((s) => `<td>${esc(labelOf(s, t.choices[s.id]))}</td>`).join("")}<td>${esc(endingOf(t.choices).title)}</td></tr>`).join("")}</tbody></table>
  <div class="quotes">${playtests.map((t) => `<div><b>${esc(t.who)}</b>${t.quote ? `<p>「${esc(t.quote)}」</p>` : ""}${t.observed ? `<p class="observed">${esc(t.observed)}</p>` : ""}</div>`).join("")}</div><div class="changes"><h3>試玩後改了什麼</h3><ul>${playtestNotes.changes.map((c) => `<li>${esc(c)}</li>`).join("")}</ul></div>`;
