/* Speaking instead of typing, wherever there is something to write. Two ways, and the person chooses:
   "write" turns speech into words with the browser's own recognition, on the device when the browser can do that,
   "keep"  records the voice and stores it on this device only. Nothing listens before a tap, and it always ends by itself. */
const Clips = (() => { // recordings, in the browser's database, apart from the text
  let db = null; const open = () => db ||= new Promise((ok, no) => { const r = indexedDB.open("scrollwell", 1); r.onupgradeneeded = () => r.result.createObjectStore("voice"); r.onsuccess = () => ok(r.result); r.onerror = () => { db = null; no(r.error); }; });
  const run = async (mode, f) => { const s = (await open()).transaction("voice", mode).objectStore("voice"), q = f(s); return new Promise((ok, no) => { q.onsuccess = () => ok(q.result); q.onerror = () => no(q.error); }); };
  const OK_ID = /^v[a-z0-9]{6,24}$/, OK_SOUND = /^data:audio\/(mp4|webm|ogg|mpeg|aac)[^,]{0,40};base64,[\w+/=]+$/;
  const text = (b) => new Promise((ok, no) => { const r = new FileReader(); r.onload = () => ok(String(r.result)); r.onerror = () => no(r.error); r.readAsDataURL(b); });
  return {
    put:(id, blob) => run("readwrite", s => s.put(blob, id)), get:(id) => run("readonly", s => s.get(id)), drop:(ids) => Promise.all(ids.map(id => run("readwrite", s => s.delete(id)))), clear:() => run("readwrite", s => s.clear()),
    valid:(v) => !!v && OK_ID.test(v.id) && Number.isFinite(v.sec),
    /* recordings that nothing points to any more, for example after closing the app in the middle */
    async sweep() { const keys = await run("readonly", s => s.getAllKeys()), all = Object.keys(localStorage).filter(k => k.startsWith("scrollwell.")).map(k => localStorage.getItem(k)).join(); return this.drop(keys.filter(k => !all.includes(k))); },
    async pack(ids) { const out = {}; for (const id of ids) { const b = await run("readonly", s => s.get(id)); if (b) out[id] = await text(b); } return out; },
    async unpack(all) { for (const [id, d] of Object.entries(all && typeof all === "object" ? all : {})) { if (!OK_ID.test(id) || typeof d !== "string" || d.length > 8e6 || !OK_SOUND.test(d)) continue; const [head, body] = d.split(","), raw = atob(body), u = new Uint8Array(raw.length); for (let i = 0; i < raw.length; i++) u[i] = raw.charCodeAt(i); await run("readwrite", s => s.put(new Blob([u], { type:head.slice(5).split(";")[0] }), id)); } },
  };
})();

const Voice = (() => {
  const SR = window.SpeechRecognition || window.webkitSpeechRecognition, LIMIT = 180, ANDROID = /android/i.test(navigator.userAgent);
  const canKeep = () => !!(navigator.mediaDevices?.getUserMedia && window.MediaRecorder && window.indexedDB); let refused = false; const canWrite = () => !!SR && !refused;
  let on = null, pending = null, asking = false, turn = 0; // turn: goes up whenever something is called off, so an answer that comes late starts nothing
  const able = new Map(); // language -> can this device write it down by itself? Asked at the first tap in that language, not before
  const base = (l) => String(l).split("-")[0], own = () => navigator.language || "en-US", english = () => navigator.languages?.find(l => base(l) === "en") || "en-US";
  const langFor = (el) => el.hasAttribute("data-ask") ? english() : APP.state.voiceLang || own(), name = (l) => { try { return new Intl.DisplayNames(["en"], { type:"language" }).of(base(l)); } catch { return base(l); } };
  async function ask(lang) { if (!able.has(lang)) able.set(lang, SR?.available ? await Promise.race([SR.available({ langs:[lang], quality:"dictation", processLocally:true }).then(v => v === "available", () => false), new Promise(ok => setTimeout(() => ok(false), 1200))]) : false); return able.get(lang); }
  /* a yes to "on this device" is not a yes to anyone else handling the sound */
  const allowed = (lang) => APP.state.voiceOk === "remote" || APP.state.voiceOk === "local" && able.get(lang) === true;

  /* the button next to a field; empty where this browser can't do it */
  function button(id, o = {}) {
    if (!(canWrite() || o.keep && canKeep())) return "";
    return `<button type="button" class="mic ${o.label ? "wide" : ""}" data-act="mic" data-for="${id}" ${o.keep ? "data-keep" : ""} ${o.ask ? "data-ask" : ""} aria-label="${o.label || "Speak"} instead of typing">${icon("mic", 20)}${o.label ? `<span>${o.label}</span>` : ""}</button>`;
  }
  const put = (v) => { const f = on.f; if (!f.isConnected) return quit(); const m = +f.getAttribute("maxlength") || 2000; f.value = v.slice(0, m); f.dispatchEvent(new Event("input", { bubbles:true })); f.scrollTop = f.scrollHeight; };

  /* the small bar while it listens */
  function bar() {
    let b = $("#voicebar"); if (!b) { b = document.createElement("div"); b.id = "voicebar"; document.body.append(b); }
    const other = on.way === "write" && !on.ask ? (base(on.lang) !== base(own()) ? own() : base(own()) !== "en" ? english() : null) : null;
    b.innerHTML = `<div class="vb-w" aria-hidden="true">${"<i></i>".repeat(5)}</div><p role="status"><b>${on.way === "write" ? "Writing down what you say" : "Keeping your voice"}</b><span class="vb-t">${on.way === "write" ? `in ${esc(name(on.lang))}` : "0:00"}</span></p>${other ? `<button class="linkbtn" data-act="voice-lang" data-v="${esc(other)}">${esc(name(other))}</button>` : ""}<button class="btn btn-primary" data-act="voice-stop">Done</button>`;
    document.querySelectorAll(`.mic[data-for="${on.id}"]`).forEach(e => e.classList.add("on"));
  }
  const clock = (s) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, "0")}`;
  function over() { const was = on; on = null; clearInterval(was?.tick); $("#voicebar")?.remove(); document.querySelectorAll(".mic.on").forEach(e => e.classList.remove("on")); return was; }

  /* speech into words, straight into the field */
  function write(el, id, before) {
    const f = document.getElementById(id), rec = new SR(), s = on = { way:"write", id, el, f, ask:el.hasAttribute("data-ask"), lang:langFor(el), rec, base:before ?? (f.value.trim() ? f.value.trimEnd() + " " : ""), past:"", heard:"", at:Date.now(), tries:0 };
    rec.lang = s.lang; rec.interimResults = true; rec.continuous = !ANDROID; // Android repeats itself when continuous, so there it goes sentence by sentence
    if (able.get(s.lang)) rec.processLocally = true;
    rec.onresult = (e) => { if (on !== s) return; s.tries = 0; let t = ""; for (const r of e.results) { const w = r[0].transcript; t += t && !/\s$/.test(t) && !/^\s/.test(w) ? " " + w : w; } s.heard = t; const all = (s.past + t).trimStart(); put(s.base + (s.base ? all : all.charAt(0).toUpperCase() + all.slice(1))); };
    rec.onerror = (e) => { s.error = e.error; };
    rec.onend = () => {
      if (on !== s) return;
      if (!s.error && !s.stop && f.isConnected && !document.hidden && Date.now() - s.at < LIMIT * 1000 && s.tries++ < 3) { if (s.heard) { s.past += s.heard.trim() + " "; s.heard = ""; } try { rec.start(); return; } catch { /* it doesn't want to go on, so this is the end */ } }
      over(); if (["not-allowed", "service-not-allowed", "language-not-supported", "audio-capture", "network"].includes(s.error)) return trouble(s);
      if (s.ask && f.isConnected && f.value.trim()) f.form?.requestSubmit();
    };
    s.end = () => { s.stop = true; try { rec.stop(); } catch { over(); } }; s.quit = () => { over(); try { rec.abort(); } catch { /* already over */ } };
    f.blur(); try { rec.start(); } catch { over(); return; } s.tick = setInterval(() => { if (Date.now() - s.at > LIMIT * 1000) s.end(); }, 1000); bar();
  }
  function trouble(s) {
    const k = s.el.hasAttribute("data-keep") && canKeep();
    if (s.error === "not-allowed") toast("The microphone is off for this page. You can allow it in your browser's settings.");
    else if (s.error === "network") toast(k ? "Writing it down needs a connection. Your voice can still be kept." : "Writing it down needs a connection.");
    else { refused = true; if (k) choose(s.el, "Writing it down doesn't work here."); else toast("That doesn't work in this browser. The microphone on your keyboard does the same."); }
  }

  /* the voice itself, kept on this device */
  async function keep(el, id) {
    const f = document.getElementById(id), mine = ++turn; let stream; asking = true; try { stream = await navigator.mediaDevices.getUserMedia({ audio:{ echoCancellation:true, noiseSuppression:true } }); } catch (err) { toast(err.name === "NotAllowedError" ? "The microphone is off for this page. You can allow it in your browser's settings." : "I couldn't find a microphone."); return; } finally { asking = false; }
    if (on || mine !== turn || document.hidden || !f?.isConnected) { stream.getTracks().forEach(t => t.stop()); return; }
    const type = ["audio/mp4", "audio/webm;codecs=opus", "audio/ogg;codecs=opus"].find(t => MediaRecorder.isTypeSupported(t)), rec = new MediaRecorder(stream, { ...(type ? { mimeType:type } : {}), audioBitsPerSecond:48000 }), parts = [], AC = window.AudioContext || window.webkitAudioContext, ac = AC && new AC(), an = ac?.createAnalyser(), s = on = { way:"keep", id, el, f, at:Date.now() };
    if (an) { an.fftSize = 256; ac.createMediaStreamSource(stream).connect(an); } const buf = an && new Uint8Array(an.fftSize);
    rec.ondataavailable = (e) => { if (e.data.size) parts.push(e.data); };
    rec.onstop = async () => {
      stream.getTracks().forEach(t => t.stop()); ac?.close(); const sec = Math.round((Date.now() - s.at) / 1000); if (on === s) over(); if (s.gone || sec < 1 || !parts.length) return;
      const vid = "v" + Date.now().toString(36) + Math.floor(Math.random() * 1e6).toString(36);
      try { await Clips.put(vid, new Blob(parts, { type:(rec.mimeType || "audio/mp4").split(";")[0] })); } catch { toast("There's no room left on this device for a recording."); return; }
      if (f.isConnected) f.dispatchEvent(new CustomEvent("voice:clip", { bubbles:true, detail:{ id:vid, sec } })); else Clips.drop([vid]);
    };
    s.end = () => { if (rec.state !== "inactive") rec.stop(); else over(); }; s.quit = () => { s.gone = true; s.end(); };
    document.activeElement?.blur(); rec.start(1000); bar();
    s.tick = setInterval(() => { const sec = (Date.now() - s.at) / 1000, b = $("#voicebar"); if (!b) return; b.querySelector(".vb-t").textContent = clock(sec); if (!f.isConnected) return s.quit(); if (an) { an.getByteTimeDomainData(buf); let m = 0; for (const v of buf) m = Math.max(m, Math.abs(v - 128)); b.style.setProperty("--level", Math.min(1, m / 60).toFixed(2)); } if (sec >= LIMIT) s.end(); }, 120);
  }

  /* first time: say what happens with the sound, and let the person pick. On a layer of its own, because the field may be in a sheet */
  const shut = () => { $("#voiceask")?.remove(); pending = null; };
  function choose(el, why = "") {
    shut(); pending = el; const k = el.hasAttribute("data-keep") && canKeep(), local = able.get(langFor(el)) === true, opt = (way, ic, t, d) => `<button class="opt big" data-act="voice-way" data-v="${way}">${tile(ic, "t-sky")}<span><b>${t}</b><span>${d}</span></span></button>`, box = document.createElement("div"); box.id = "voiceask";
    box.innerHTML = `<div class="backdrop" data-act="voice-cancel"></div><div class="sheet" tabindex="-1" role="dialog" aria-modal="true" aria-label="Speak instead of typing"><button class="sheet-x" data-act="voice-cancel" aria-label="Close">${icon("x", 20)}</button><h2>Say it instead of typing</h2>${why ? `<p class="muted">${why}</p>` : ""}<div class="cards1">
      ${canWrite() ? opt("write", "list-todo", "Write down what I say", local ? `This device does it by itself, in ${esc(name(langFor(el)))}. The sound goes nowhere.` : `Your browser turns the sound into words${SR?.available ? `, in ${esc(name(langFor(el)))}` : ""}. Depending on the device, Apple, Google or Microsoft may handle the sound for that. I only get the words.`) : ""}
      ${k ? opt("keep", "mic", "Keep my voice", "A recording that stays on this device. Up to three minutes, and nobody hears it but you.") : ""}</div>
      <p class="small muted">I only listen after you tap, until you tap Done.${k && canWrite() ? " You can change this in You, under Your data." : ""}</p></div>`;
    document.body.append(box); box.querySelector(".sheet").focus({ preventScroll:true });
  }
  function begin(el) { const st = APP.state, k = el.hasAttribute("data-keep") && canKeep(), id = el.dataset.for; if (k && st.voice === "keep") return keep(el, id); if (canWrite() && allowed(langFor(el)) && (!k || st.voice === "write")) return write(el, id); choose(el); }
  /* find out what this device can do in that language, then start, unless it was called off meanwhile */
  async function ready(el, then) { const mine = ++turn; asking = true; if (canWrite()) await ask(langFor(el)); asking = false; if (mine === turn && !document.hidden && el.isConnected) then(); }

  ACTS.mic = (el) => { if (asking) { turn++; return; } if (on) { const same = on.id === el.dataset.for; on.end(); if (same) return; } return ready(el, () => begin(el)); };
  ACTS["voice-cancel"] = () => { turn++; shut(); };
  ACTS["voice-way"] = (b) => { const st = APP.state, el = pending, way = b.dataset.v; if (!el) return; if (way === "write") st.voiceOk = able.get(langFor(el)) === true ? "local" : "remote"; if (el.hasAttribute("data-keep")) st.voice = way; save(); shut(); if (el.isConnected) way === "keep" ? keep(el, el.dataset.for) : write(el, el.dataset.for); };
  ACTS["voice-stop"] = () => on?.end();
  ACTS["voice-lang"] = (b) => { const s = on; if (s?.way !== "write") return; APP.state.voiceLang = b.dataset.v; save(); s.quit(); return ready(s.el, () => allowed(langFor(s.el)) ? write(s.el, s.id) : choose(s.el)); }; // another language may mean someone else handles the sound: then it asks again
  ACTS["voice-set"] = (b) => { APP.state.voice = b.dataset.v || null; save(); refresh(); }; // a preference, not a permission

  /* listening to a recording again */
  let play = null; const still = () => { if (!play) return; play.a.pause(); URL.revokeObjectURL(play.a.src); play.b.classList.remove("on"); play = null; };
  const clip = (v, extra = "") => `<span class="clip"><button type="button" data-act="voice-play" data-v="${esc(v.id)}" aria-label="Play your voice, ${Math.max(1, Math.round(v.sec))} seconds">${icon("play", 16)}<span>Your voice, ${clock(v.sec)}</span></button>${extra}</span>`;
  ACTS["voice-play"] = async (b) => { const same = play?.b === b; still(); if (same) return; const blob = await Clips.get(b.dataset.v).catch(() => null); if (!blob) { toast("This recording isn't on this device."); return; } const a = new Audio(URL.createObjectURL(blob)); play = { a, b }; b.classList.add("on"); a.onended = still; a.play().catch(still); };

  const quit = () => { turn++; shut(); on?.quit(); still(); };
  /* a part of the page goes away: whatever was listening for it stops */
  const leave = (root) => { if (on && root.contains(on.f) || pending && root.contains(pending)) quit(); else if (asking) turn++; };
  document.addEventListener("visibilitychange", () => { if (document.hidden) { turn++; on?.end(); still(); } });
  return { button, clip, quit, leave, get asking() { return !!$("#voiceask"); }, canWrite, canKeep, get on() { return on?.way || null; } };
})();
