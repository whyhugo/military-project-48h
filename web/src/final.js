// 《斷線 48 小時：你會怎麼選？》：開場、五次選擇、三種結局、燈滅到燈亮的轉場。
// 沒有 JS 時，所有情境、選項與後果會依序列出，內容仍可閱讀。
(() => {
  const root = document.documentElement;
  if (!window.gsap) return;
  root.classList.add("js");

  const DATA = JSON.parse(document.getElementById("game-data").textContent);
  const reduceMotion = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const TOTAL_HOURS = 48;
  const $ = (s, el = document) => el.querySelector(s);
  const $$ = (s, el = document) => [...el.querySelectorAll(s)];

  const steps = $$(".step");
  const picks = {}; // { "scene-01": choice }
  let current = steps[0];
  let busy = false;

  // ───────── 光 ─────────
  const layers = Object.fromEntries($$(".ground__layer").map((el) => [el.dataset.layer, el]));
  let light = null;
  function setLight(name, duration = 0.9) {
    if (!name || name === light) return;
    const all = Object.values(layers);
    const prev = layers[light], next = layers[name];
    light = name;
    root.dataset.now = name;
    gsap.killTweensOf(all);
    if (reduceMotion || !prev) return all.forEach((el) => gsap.set(el, { opacity: el === next ? 1 : 0, zIndex: el === next ? 2 : 0 }));
    // 只有上一層與下一層參與淡入，其餘歸零（避免中斷的淡入留下別段的亮色）
    all.forEach((el) => { if (el !== prev && el !== next) gsap.set(el, { opacity: 0, zIndex: 0 }); });
    gsap.set(prev, { opacity: 1, zIndex: 1 });
    gsap.set(next, { zIndex: 2 });
    gsap.to(next, { opacity: 1, duration, ease: "power2.out", onComplete: () => gsap.set(prev, { opacity: 0, zIndex: 0 }) });
  }

  // 往下捲到作品說明時是白天，回到遊戲時還原該幕的光
  const docs = $("#docs");
  const syncLight = () => { if (!busy) setLight(docs.getBoundingClientRect().top <= innerHeight * 0.55 ? "day" : current.dataset.light); };
  addEventListener("scroll", syncLight, { passive: true });

  // ───────── 時間軸 ─────────
  const clock = $(".rail__clock"), nowLabel = $(".rail__now"), track = $(".rail__track"), cursor = $(".rail__cursor"), fill = $(".rail__fill");
  const desktop = matchMedia("(min-width: 72rem)");
  const time = { h: 0 };
  function drawTime() {
    const m = Math.round(time.h * 60);
    clock.textContent = `${String(Math.floor(m / 60)).padStart(2, "0")}:${String(m % 60).padStart(2, "0")}`;
    const p = time.h / TOTAL_HOURS;
    if (desktop.matches) { gsap.set(cursor, { x: 0, y: p * track.clientHeight }); gsap.set(fill, { scaleX: 1, scaleY: p }); }
    else { gsap.set(cursor, { y: 0, x: p * track.clientWidth }); gsap.set(fill, { scaleY: 1, scaleX: p }); }
  }
  function markStops(step) {
    const h = Number(step.dataset.hour);
    $$(".rail__stop").forEach((li) => {
      const t = Number(li.dataset.hour);
      li.classList.toggle("is-past", t < h);
      li.classList.toggle("is-now", t === h);
    });
    nowLabel.textContent = step.dataset.title;
  }
  addEventListener("resize", drawTime);
  desktop.addEventListener("change", drawTime);

  // ───────── 換幕：燈滅、時間往前走、燈再亮 ─────────
  function show(step) {
    steps.forEach((s) => s.classList.toggle("is-active", s === step));
    current = step;
    markStops(step);
    scrollTo(0, 0);
  }
  function go(step) {
    if (busy || !step) return;
    const from = current, hour = Number(step.dataset.hour);
    const focusHead = () => $("[data-focus]", step)?.focus({ preventScroll: true });
    if (reduceMotion) { show(step); time.h = hour; drawTime(); setLight(step.dataset.light); return focusHead(); }
    busy = true;
    const inner = $(".wrap", step), img = $("img", step);
    const tl = gsap.timeline({ onComplete: () => { busy = false; gsap.set([from.querySelector(".wrap"), inner], { clearProps: "opacity" }); if (img) gsap.set(img, { clearProps: "filter" }); syncLight(); } });
    tl.to($(".wrap", from), { opacity: 0, duration: 0.35, ease: "power2.in" })
      .add(() => setLight("void", 0.5), "<")
      .to(time, { h: hour, duration: hour === Number(from.dataset.hour) ? 0.2 : 1.1, ease: "power2.inOut", onUpdate: drawTime }, "-=0.05")
      .add(() => { show(step); gsap.set(inner, { opacity: 0 }); setLight(step.dataset.light, 1); focusHead(); })
      .to(inner, { opacity: 1, duration: 0.6, ease: "power2.out" });
    if (img) tl.fromTo(img, { filter: "brightness(0.25) saturate(0.6)" }, { filter: "brightness(1) saturate(1)", duration: 1.1, ease: "power2.out" }, "<");
  }
  const after = (step) => steps[steps.indexOf(step) + 1];

  // ───────── 選擇 ─────────
  function choose(step, id) {
    const scene = DATA.scenes.find((s) => s.id === step.dataset.scene);
    if (!scene || picks[scene.id]) return;
    picks[scene.id] = scene.choices.find((c) => c.id === id);
    step.classList.add("is-answered");
    $$(".choices li", step).forEach((li) => {
      li.classList.toggle("is-picked", li.dataset.id === id);
      $("button", li).disabled = true;
    });
    const outcome = $(`.outcome[data-for="${id}"]`, step);
    outcome.classList.add("is-shown");
    // 前面的選擇會改變後面的情境
    const echo = $(".echo", outcome);
    if (echo) echo.hidden = !Object.values(picks).some((c) => c.id === echo.dataset.when);
    const result = $(".result", step);
    if (!reduceMotion) gsap.fromTo(result, { opacity: 0, y: 10 }, { opacity: 1, y: 0, duration: 0.5, ease: "power3.out", clearProps: "transform,opacity" });
    outcome.focus({ preventScroll: true });
    result.scrollIntoView({ block: "nearest", behavior: reduceMotion ? "auto" : "smooth" });
  }

  // ───────── 結局 ─────────
  function resultText(ending) {
    const lines = DATA.scenes.map((s) => `${s.time} ${picks[s.id].label}`);
    return [`《${DATA.title}》試玩結果`, `結局：${ending.title}`, "", ...lines, "", "最猶豫的是哪一題？為什麼？", "", "", "如果真的發生，我會不一樣的地方：", "", "", DATA.site].join("\n");
  }
  function finish(step) {
    const score = Object.values(picks).reduce((n, c) => n + c.score, 0);
    const ending = DATA.endings.find((e) => score >= e.min);
    $$(".ending", step).forEach((el) => el.classList.toggle("is-shown", el.dataset.ending === ending.id));
    $(".finale__figure", step).dataset.tone = ending.id;
    let same = 0;
    DATA.scenes.forEach((s) => {
      $(`[data-you="${s.id}"]`, step).textContent = picks[s.id].label;
      if (picks[s.id].id === s.midterm) same++;
    });
    $(".recap__same", step).textContent = same === 0 ? "你和期中版的我，五次都做了不同的選擇。" : `你和期中版的我，有 ${same} 次做了同樣的選擇。`;
    $(".copybox", step).value = resultText(ending);
    $("#copy-state").textContent = "";
    $(".copybox", step).hidden = true;
  }
  function restart() {
    Object.keys(picks).forEach((k) => delete picks[k]);
    steps.forEach((s) => {
      s.classList.remove("is-answered");
      $$(".is-picked, .is-shown", s).forEach((el) => el.classList.remove("is-picked", "is-shown"));
      $$(".choice", s).forEach((b) => { b.disabled = false; });
      $$(".echo", s).forEach((e) => { e.hidden = true; });
    });
    go(steps[1]);
  }

  document.addEventListener("click", async (e) => {
    const t = e.target.closest("button");
    if (!t) return;
    const step = t.closest(".step");
    if (t.matches(".choice")) choose(step, t.closest("li").dataset.id);
    else if (t.matches("[data-next]")) {
      const next = after(step);
      if (next?.dataset.step === "ending" && !busy) finish(next);
      go(next);
    } else if (t.matches("[data-restart]")) restart();
    else if (t.matches("[data-copy]")) {
      const box = $(".copybox", step), state = $("#copy-state");
      box.hidden = false;
      try { await navigator.clipboard.writeText(box.value); state.textContent = "已複製，貼給傳連結給你的人就可以了。"; }
      catch { box.focus(); box.select(); state.textContent = "瀏覽器不讓網頁自動複製，請手動複製框裡的文字。"; }
    }
  });

  // ───────── 開場 ─────────
  const intro = $("#intro");
  let introTl = null;
  function closeIntro() {
    if (!root.classList.contains("intro-open")) return;
    introTl?.kill();
    const done = () => { root.classList.remove("intro-open"); intro.hidden = true; $("#start-title").focus({ preventScroll: true }); drawTime(); };
    gsap.to(intro, { opacity: 0, duration: 0.6, ease: "power2.in", onComplete: done });
  }
  if (!reduceMotion && !location.hash) {
    root.classList.add("intro-open");
    introTl = gsap.timeline({ onComplete: closeIntro });
    introTl.to("#intro-progress", { scaleX: 1, duration: 10, ease: "none" });
    $("#intro-skip").addEventListener("click", (e) => { e.preventDefault(); closeIntro(); });
    addEventListener("keydown", (e) => { if (e.key === "Escape") closeIntro(); });
    $("#intro-skip").focus({ preventScroll: true });
  } else intro.hidden = true;

  // 起始狀態（從錨點進來時，瀏覽器會自己捲到作品說明）
  steps.forEach((s) => s.classList.toggle("is-active", s === current));
  markStops(current);
  drawTime();
  if (location.hash) $(location.hash)?.scrollIntoView();
  syncLight();
})();
