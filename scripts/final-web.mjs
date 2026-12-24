// 期末互動網頁的 HTML：開始畫面、五幕選擇、結局、作品說明。
import { read, readPkg, data, scenes, SITE, REPO, esc, hourOf, linkText, icon, introSvg, collectSources } from "./lib.mjs";
import { TITLE, TITLE_A, TITLE_B, LIGHT, endings, playtests, playtestNotes, playtestTitle, author, hasReflection, reflection, midReflection, play, last, statement, endingOf, labelOf, midtermEnding, introTitles, compareTable, courseTable } from "./final-data.mjs";

const byline = `《${TITLE}》全民國防導論期末作業<br>${esc(author.school)}${author.department ? ` ${esc(author.department)}` : ""} ${esc(author.name)}，${esc(author.date)}`;
const DESC = "停電斷網的 48 小時，你有五次選擇。每次選完，對照國防部全民安全指引，看看你會走到哪一種結局。";

// playtests.json 每筆：{ "who": "室友，大二", "choices": { "scene-01": "phone", … }, "quote": "原話", "observed": "我觀察到的" }
const testerHtml = (t, h) => `<article class="tester"><${h}>${esc(t.who)}：${esc(endingOf(t.choices).title)}</${h}>${t.quote ? `<blockquote>「${esc(t.quote)}」</blockquote>` : ""}<p>${play.map((s) => `${esc(s.time)} ${esc(labelOf(s, t.choices[s.id]))}`).join("；")}。</p>${t.observed ? `<p>${esc(t.observed)}</p>` : ""}</article>`;

const stepHtml = (s, img) => `
    <section class="step" data-step="${s.id}" data-scene="${s.id}" data-light="${LIGHT[s.id]}" data-hour="${hourOf(s.time)}" data-title="${esc(s.title)}" aria-labelledby="${s.id}-q">
      <div class="wrap play play--${LIGHT[s.id]}">
        <div>
          <header class="play__head"><time>${esc(s.time)}</time><h2 tabindex="-1" data-focus>${esc(s.title)}</h2></header>
          <figure class="scene__figure"><img src="${img.src}" alt="${esc(s.image_alt)}" width="1920" height="1072" decoding="async"><span class="ai-tag">AI 生成</span></figure>
          <p class="play__situation">${esc(s.situation)}</p>
        </div>
        <div class="play__panel">
          <h3 class="play__question" id="${s.id}-q">${esc(s.question)}</h3>
          <ul class="choices">${s.choices.map((c) => `
            <li data-id="${c.id}"><button type="button" class="choice">${icon(c.icon)}<span>${esc(c.label)}</span>${icon("check")}</button></li>`).join("")}
          </ul>
          <div class="result">${s.choices.map((c) => `
            <div class="outcome" data-for="${c.id}" tabindex="-1"><p>${esc(c.outcome)}</p>${c.echo ? `<p class="echo" data-when="${c.echo.when}" hidden>${esc(c.echo.text)}</p>` : ""}</div>`).join("")}
            <div class="guide">
              <div class="guide__head">${icon("lightbulb")}<h3>指引怎麼說</h3></div>
              <p>${esc(s.guide.text)}</p>
              <small>國防部《全民安全指引》${esc(s.guide.pages)}</small>
            </div>
            <button type="button" class="start next" data-next>${s === play.at(-1) ? "等到燈亮" : "時間往前走"}</button>
          </div>
        </div>
      </div>
    </section>`;

export function webHtml(images) {
  const css = ["web/src/tokens.css", "web/src/base.css", "web/src/page.css", "web/src/final.css"].map(read);
  const stampEnd = css[2].indexOf("\n\n");
  const stylesheet = [css[2].slice(0, stampEnd), css[0], css[1], css[2].slice(stampEnd), css[3]].join("\n");
  const refs = collectSources();
  const game = {
    title: TITLE, site: SITE,
    scenes: play.map((s) => ({ id: s.id, time: s.time, midterm: s.midterm, choices: s.choices.map(({ id, label, score }) => ({ id, label, score })) })),
    endings: endings.map(({ id, min, title }) => ({ id, min, title })),
  };
  const stops = scenes.map((s) => `
        <li class="rail__stop" data-hour="${hourOf(s.time)}" style="--at: ${((hourOf(s.time) / 48) * 100).toFixed(3)}%"><span><time>${esc(s.time)}</time></span></li>`).join("");

  return `<!doctype html>
<html lang="zh-Hant-TW">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(TITLE)}</title>
<meta name="description" content="${esc(DESC)}">
<meta name="color-scheme" content="dark light">
<link rel="canonical" href="${esc(SITE)}">
<meta property="og:type" content="website">
<meta property="og:url" content="${esc(SITE)}">
<meta property="og:title" content="${esc(TITLE)}">
<meta property="og:description" content="${esc(DESC)}">
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Noto+Sans+TC:wght@400;700&family=Noto+Serif+TC:wght@700&display=swap">
<style>
${stylesheet}
</style>
</head>
<body>
<div class="ground" aria-hidden="true">${["void", "dusk", "phone", "deep", "overcast", "lantern", "dawn", "day"].map((l) => `
  <div class="ground__layer" data-layer="${l}" data-light="${l}"></div>`).join("")}
</div>

<section class="intro" id="intro" data-light="void" aria-label="開場動畫">
  <div class="intro__frame">
${introSvg(introTitles)}
  </div>
  <div class="intro__bar">
    <div class="intro__progress" aria-hidden="true"><span id="intro-progress"></span></div>
    <a class="btn btn--quiet" id="intro-skip" href="#start">${icon("skip-forward")}略過開場</a>
  </div>
</section>

<div class="rail rail--game" aria-hidden="true">
  <p class="rail__clock">00:00</p>
  <p class="rail__now">停電之前</p>
  <div class="rail__track">
    <span class="rail__line"></span>
    <span class="rail__fill"></span>
    <span class="rail__cursor"></span>
    <ol class="rail__stops">${stops}
    </ol>
  </div>
</div>

<div class="page">
  <main>
    <section class="step step--start" data-step="start" data-light="dusk" data-hour="0" data-title="停電之前">
      <div class="wrap">
        <h1 id="start-title" tabindex="-1" data-focus><span>${esc(TITLE_A)}：</span><span>${esc(TITLE_B)}</span></h1>
        <p class="cover__lede">停電、斷網，沒有人知道原因。接下來的 48 小時，你有五次選擇。</p>
        <p class="start-row"><button type="button" class="start" data-next>從 00:00 開始</button><a href="#docs">先看作品說明</a></p>
        <p class="byline">${byline}</p>
      </div>
    </section>
${play.map((s, i) => stepHtml(s, images[i])).join("\n")}

    <section class="step" data-step="ending" data-light="dawn" data-hour="48" data-title="${esc(last.title)}" aria-label="結局">
      <div class="wrap finale">
        <header class="play__head"><time>${esc(last.time)}</time><h2 tabindex="-1" data-focus>${esc(last.title)}</h2></header>
        <div class="finale__top">
          <figure class="scene__figure finale__figure"><img src="${images[5].src}" alt="${esc(last.image_alt)}" width="1920" height="1072" decoding="async"><span class="ai-tag">AI 生成</span></figure>
          <div>${endings.map((e) => `
            <article class="ending" data-ending="${e.id}">
              <div><h3>${esc(e.title)}</h3><p class="ending__text">${esc(e.text)}</p></div>
              <div class="todo-now"><h4>現在就能做的三件事</h4><ol>${e.next_steps.map((n) => `<li><span>${esc(n.text)}</span><small>${n.pages ? `指引 ${esc(n.pages)}` : ""}</small></li>`).join("")}</ol></div>
            </article>`).join("")}
          </div>
        </div>
        <div class="recap">
          <h3>你和期中版的我</h3>
          <table class="table">
            <thead><tr><th scope="col">時刻</th><th scope="col">你選了</th><th scope="col">期中版的我</th></tr></thead>
            <tbody>${play.map((s) => `
              <tr><th scope="row"><time>${esc(s.time)}</time></th><td data-th="你選了" data-you="${s.id}">（玩過一次就會出現）</td><td data-th="期中版的我">${esc(labelOf(s, s.midterm))}</td></tr>`).join("")}
            </tbody>
          </table>
          <p class="recap__same"></p>
          <p>把期中版主角的五個選擇放進來算，他走到的結局是「${esc(midtermEnding)}」。</p>
        </div>
        <div class="finale__actions">
          <button type="button" class="btn btn--quiet" data-copy>${icon("copy")}複製我的結果</button>
          <button type="button" class="link" data-restart>再選一次</button>
          <a href="#docs">看作品說明</a>
          <p id="copy-state" role="status"></p>
        </div>
        <textarea class="copybox" readonly hidden aria-label="試玩結果文字"></textarea>
      </div>
    </section>
  </main>

  <div id="docs">
    ${hasReflection ? `<section class="closing" id="final-reflection" data-light="day" aria-labelledby="fr-title">
      <div class="wrap closing__grid"><h2 id="fr-title">期末反思</h2><div class="prose">${reflection}</div></div>
    </section>` : ""}
    <section class="closing closing--quiet" id="course" data-light="day" aria-labelledby="co-title">
      <div class="wrap closing__grid"><h2 id="co-title">和課程的連結</h2><div>${courseTable()}</div></div>
    </section>
    ${playtests.length ? `<section class="closing" id="playtests" data-light="day" aria-labelledby="pt-title">
      <div class="wrap closing__grid"><h2 id="pt-title">${playtestTitle}</h2><div class="testers"><p>${esc(playtestNotes.intro)}</p>${playtests.map((t) => testerHtml(t, "h3")).join("")}<div class="prose"><h3>試玩後改了什麼</h3><ul>${playtestNotes.changes.map((c) => `<li>${esc(c)}</li>`).join("")}</ul></div></div></div>
    </section>` : ""}
    <section class="closing closing--quiet" id="compare" data-light="day" aria-labelledby="cp-title">
      <div class="wrap closing__grid"><h2 id="cp-title">從期中到期末</h2><div>${compareTable()}<p class="refs__checked"><a href="midterm.html">看期中版《${esc(data.title)}》</a></p></div></div>
    </section>
    <section class="closing closing--quiet" id="reflection" data-light="day" aria-labelledby="mr-title">
      <div class="wrap closing__grid"><h2 id="mr-title">期中反思</h2><div class="prose">${midReflection}</div></div>
    </section>
    <section class="closing closing--quiet" id="ai-statement" data-light="day" aria-labelledby="ai-title">
      <div class="wrap closing__grid"><h2 id="ai-title">AI 使用聲明</h2><div class="prose">${statement}</div></div>
    </section>
    <section class="closing closing--quiet" id="references" data-light="day" aria-labelledby="refs-title">
      <div class="wrap closing__grid"><h2 id="refs-title">參考資料</h2><ol class="refs">${refs.map((r) => `
          <li><a href="${esc(r.url)}" target="_blank" rel="noopener">${linkText(r.title)}</a><small>${esc(r.url)}</small></li>`).join("")}</ol></div>
    </section>
    <footer class="colophon" data-light="day">
      <div class="wrap"><div class="colophon__inner">
        <strong>本作品圖像由 AI 生成，情境為虛構。</strong>
        <p>${byline.replace("<br>", "，")}。圖像：Google Gemini；文字協作：Claude。</p>
        <p>字體 Noto Serif TC、Noto Sans TC（SIL Open Font License），動畫 GSAP，圖示 Lucide。</p>
        <p class="colophon__links"><a href="report.pdf">下載期末 PDF</a><a href="midterm.html">期中版</a><a href="${esc(REPO)}" target="_blank" rel="noopener">GitHub 原始碼${icon("external-link")}</a></p>
      </div></div>
    </footer>
  </div>
</div>

<script type="application/json" id="game-data">${JSON.stringify(game).replace(/</g, "\\u003c")}</script>
<script>${readPkg("gsap/dist/gsap.min.js")}</script>
<script>${read("web/src/final.js")}</script>
</body>
</html>
`;
}
