/* The ScrollWell film. It plays once, when someone opens the app for the first time, and can be skipped at any moment.
   After that it waits in You and on the welcome screen. It starts silent, because sound is off until someone turns it on;
   the captions carry it until then. With reduced motion or data saving it waits for a tap. */
const Opening = (() => {
  const KEY = "scrollwell.film", LENGTH = "3:46";
  let box = null, video = null, first = false, back = null, ready = null, quit = null, shut = [], quietT = 0, slowT = 0, again = false;
  const part = (s) => box.querySelector(s), clock = (s) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, "0")}`;
  /* the captions are drawn here, large and below the picture. As "metadata" the iPhone doesn't lay its own ones on top */
  /* once per device. Not when the feed was just opened, not in a sample profile, not without a connection.
     The 0 shows that this browser can remember it at all; if it can't, the film would come back every time */
  function due(q) {
    if (store.get(KEY) || navigator.onLine === false || q.get("from") || q.get("profile") || route().view === "catch") return false;
    store.set(KEY, 0); return store.get(KEY) === 0;
  }
  const seen = () => store.set(KEY, 1);
  /* the app is drawn only when the film is about to end, so the island doesn't compete with it */
  const prepare = () => { const f = ready; ready = null; if (f) { Stage.hold(false); f(); } };

  function show(isFirst, whenReady) {
    if (box) return;
    first = isFirst; ready = whenReady || null; back = document.activeElement; quit = new AbortController(); again = false;
    const still = first && (Stage.reduced || navigator.connection?.saveData);
    box = Stage.el("div", "opening", `<div class="op-top"><button class="op-skip">${first ? "Skip" : "Close"}</button></div>
      <div class="op-mid"><div class="op-pic"><video src="media/film.mp4" poster="img/film.webp" playsinline preload="${still ? "none" : "auto"}" ${first ? "muted" : ""}><track kind="metadata" src="media/film.vtt" default></video></div><p class="op-cap" aria-live="polite"></p><p class="op-turn">${icon("smartphone", 18)}Turn your phone for the big picture</p></div>
      <div class="op-foot"><button class="btn btn-primary op-sound">${icon("volume-2", 20)}Play with sound</button>
        <div class="op-bar"><button class="op-ic op-play" aria-label="Pause">${icon("pause", 22)}</button><input class="op-seek" type="range" min="0" max="1000" value="0" aria-label="Position in the film"><span class="op-left">${LENGTH}</span><button class="op-ic op-mute" aria-label="Sound off">${icon("volume-2", 22)}</button></div></div>`);
    for (const [k, v] of [["role", "dialog"], ["aria-modal", "true"], ["aria-label", "The ScrollWell film"], ["tabindex", "-1"]]) box.setAttribute(k, v);
    shut = [...document.body.children].filter(e => !e.inert && e.tagName !== "SCRIPT"); shut.forEach(e => { e.inert = true; });
    document.body.append(box); document.body.classList.add("film-on"); Stage.hold(true);
    video = part("video"); video.muted = first; const o = { signal:quit.signal }, on = (t, e, f, x) => t.addEventListener(e, f, { ...x, ...o });
    const cues = part("track").track; cues.mode = "hidden"; on(cues, "cuechange", () => { const now = [...cues.activeCues || []], c = part(".op-cap"); c.textContent = now.map(c => c.text).join(" "); c.classList.toggle("twice", now.some(c => c.id === "in-picture")); }); // what the companion says is also written in the picture, readable there only when it is big
    on(part(".op-skip"), "click", () => close(true)); on(part(".op-sound"), "click", withSound); on(part(".op-play"), "click", toggle); on(part(".op-pic"), "click", () => { if (box.classList.contains("quiet")) wake(); else toggle(); });
    on(part(".op-mute"), "click", () => { if (video.muted) withSound(); else { video.muted = true; look(); } });
    on(part(".op-seek"), "input", (e) => { if (video.duration) video.currentTime = e.target.value / 1000 * video.duration; });
    for (const e of ["play", "pause", "volumechange"]) on(video, e, look);
    on(video, "playing", () => { clearTimeout(slowT); part(".op-cap").classList.remove("wait"); });
    on(video, "timeupdate", () => { const d = video.duration || 1, t = video.currentTime; part(".op-seek").value = t / d * 1000; part(".op-seek").style.setProperty("--p", `${t / d * 100}%`); part(".op-left").textContent = clock(d - t); if (t > 3) seen(); if (d - t < 4) prepare(); });
    on(video, "ended", () => close(true)); on(video, "error", () => { const f = first; close(false); if (!f) toast("The film needs a connection. Try again in a moment."); });
    on(document, "visibilitychange", () => { if (document.hidden) { again = !video.paused; video.pause(); } else if (again) play(); });
    on(window, "keydown", keys, { capture:true }); for (const e of ["pointermove", "pointerdown", "focusin"]) on(box, e, (x) => { if (!x.target.closest?.(".op-skip")) wake(); }); // when a touch makes something appear, the iPhone swallows its tap, and Skip must work at once
    look(); box.focus({ preventScroll:true }); Edges.update();
    if (!still) play();
  }
  function play() {
    clearTimeout(slowT); slowT = setTimeout(() => { if (box && video.readyState < 3) { const c = part(".op-cap"); c.classList.add("wait"); c.textContent = first ? "Still loading. You can skip it and watch it later in You." : "Still loading."; } }, 6000);
    video.play().catch(() => box && look()); // a phone in low power mode wants a tap first
  }
  const toggle = () => { if (video.paused) play(); else video.pause(); };
  /* whoever turns the sound on early hears it from the beginning */
  function withSound() { video.muted = false; if (video.currentTime < 20) video.currentTime = 0; play(); look(); }
  function look() {
    if (!box) return; const p = video.paused, m = video.muted; box.classList.toggle("silent", m); part(".op-cap").setAttribute("aria-live", m ? "polite" : "off");
    part(".op-play").innerHTML = icon(p ? "play" : "pause", 22); part(".op-play").setAttribute("aria-label", p ? "Play" : "Pause");
    part(".op-mute").innerHTML = icon(m ? "volume-x" : "volume-2", 22); part(".op-mute").setAttribute("aria-label", m ? "Sound on" : "Sound off"); wake();
  }
  /* on a wide screen the controls lie on the picture, so they step back while it plays. Skip stays */
  function wake() { if (!box) return; box.classList.remove("quiet"); clearTimeout(quietT); quietT = setTimeout(() => { if (box && !video.paused && !video.muted && !box.querySelector(":focus-visible")) box.classList.add("quiet"); }, 2600); }
  function keys(e) {
    e.stopPropagation(); wake();
    if (e.key === "Escape") { e.preventDefault(); close(true); }
    else if (e.key === " " && !e.target.closest?.("button")) { e.preventDefault(); toggle(); }
  }
  function close(done) {
    if (!box) return; if (done) seen();
    const old = box, v = video; quit.abort(); clearTimeout(quietT); clearTimeout(slowT); v.pause(); box = video = null;
    shut.forEach(e => { e.inert = false; }); document.body.classList.remove("film-on"); prepare(); Stage.hold(false); old.classList.add("out"); old.inert = true;
    setTimeout(() => { v.removeAttribute("src"); v.load(); old.remove(); Edges.update(); }, Stage.reduced ? 0 : 700);
    if (back?.isConnected && back !== document.body) back.focus({ preventScroll:true });
  }
  const card = () => `<button class="filmcard" data-act="film"><span class="fc-i">${icon("play", 24)}</span><span class="fc-t"><b>Watch the film</b><span>${LENGTH.replace(":", " min ")}, with sound</span></span></button>`;
  ACTS.film = () => { Voice.quit(); show(false); };
  return { due, show, card, get on() { return !!box; } };
})();
