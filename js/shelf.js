/* What is too big for text: recordings and photos. They live in the browser's own database on this device, and nowhere else. */
const Shelf = (() => {
  let db = null; const STORES = ["voice", "photo"];
  const open = () => db ||= new Promise((ok, no) => { const r = indexedDB.open("scrollwell", 2); r.onupgradeneeded = () => STORES.forEach(s => { if (!r.result.objectStoreNames.contains(s)) r.result.createObjectStore(s); }); r.onsuccess = () => { r.result.onversionchange = () => { r.result.close(); db = null; }; ok(r.result); }; r.onerror = () => { db = null; no(r.error); }; });
  const text = (b) => new Promise((ok, no) => { const r = new FileReader(); r.onload = () => ok(String(r.result)); r.onerror = () => no(r.error); r.readAsDataURL(b); });
  return (store, OK_ID, OK_DATA, valid) => {
    const run = async (mode, f) => { const q = f((await open()).transaction(store, mode).objectStore(store)); return new Promise((ok, no) => { q.onsuccess = () => ok(q.result); q.onerror = () => no(q.error); }); };
    return {
      put:(id, blob) => run("readwrite", s => s.put(blob, id)), get:(id) => run("readonly", s => s.get(id)), drop:(ids) => Promise.all(ids.map(id => run("readwrite", s => s.delete(id)))), clear:() => run("readwrite", s => s.clear()),
      valid:(v) => !!v && OK_ID.test(v.id) && valid(v),
      /* what nothing points to any more, for example after closing the app in the middle */
      async sweep() { const keys = await run("readonly", s => s.getAllKeys()), all = Object.keys(localStorage).filter(k => k.startsWith("scrollwell.")).map(k => localStorage.getItem(k)).join(); return this.drop(keys.filter(k => !all.includes(k))); },
      async pack(ids) { const out = {}; for (const id of ids) { const b = await run("readonly", s => s.get(id)); if (b) out[id] = await text(b); } return out; },
      async unpack(all) { for (const [id, d] of Object.entries(all && typeof all === "object" ? all : {})) { if (!OK_ID.test(id) || typeof d !== "string" || d.length > 8e6 || !OK_DATA.test(d)) continue; const [head, body] = d.split(","), raw = atob(body), u = new Uint8Array(raw.length); for (let i = 0; i < raw.length; i++) u[i] = raw.charCodeAt(i); await run("readwrite", s => s.put(new Blob([u], { type:head.slice(5).split(";")[0] }), id)); } },
    };
  };
})();
const Clips = Shelf("voice", /^v[a-z0-9]{6,24}$/, /^data:audio\/(mp4|webm|ogg|mpeg|aac)[^,]{0,40};base64,[\w+/=]+$/, v => Number.isFinite(v.sec));
const Photos = Object.assign(Shelf("photo", /^p[a-z0-9]{6,24}$/, /^data:image\/(jpeg|webp|png);base64,[\w+/=]+$/, v => v.w > 0 && v.h > 0), {
  /* smaller, turned the right way up, and drawn anew, so the place and time hidden in the file are gone */
  async take(file) {
    const url = URL.createObjectURL(file); try { const img = new Image(); img.src = url; await img.decode(); const k = Math.min(1, 1400 / Math.max(img.naturalWidth, img.naturalHeight)), w = Math.max(1, Math.round(img.naturalWidth * k)), h = Math.max(1, Math.round(img.naturalHeight * k)), c = document.createElement("canvas"); c.width = w; c.height = h; c.getContext("2d").drawImage(img, 0, 0, w, h);
      const blob = await new Promise(ok => c.toBlob(ok, "image/jpeg", .84)); if (!blob) throw new Error("This picture can't be read."); const id = "p" + Date.now().toString(36) + Math.floor(Math.random() * 1e6).toString(36); await this.put(id, blob); return { id, w, h }; } finally { URL.revokeObjectURL(url); }
  },
  seen:new Map(),
  /* an address the page can show; the first time it is fetched and the screen updates itself */
  src(id) { if (!this.seen.has(id)) { this.seen.set(id, ""); this.get(id).then(b => { if (b) { this.seen.set(id, URL.createObjectURL(b)); refresh(); document.querySelectorAll(`img[data-photo="${id}"]`).forEach(i => { i.src = this.seen.get(id); }); } }).catch(() => {}); } return this.seen.get(id); },
});
