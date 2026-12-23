/* A walk into your future: you scroll, you walk. It starts at today's small step in the morning and ends at dusk, twenty years on.
   The trees along the way are saplings here and grown there. What stands at each stop comes from the person's own words. */
import * as T from "../../vendor/three.js";
import { BUILD, MOVERS, Clay, SKY, CORAL, SUN, ball, cone, hash, rng, seasonOf } from "./place-things.js";
import { lerp, clamp, smooth, lightAt, sunDir, skyDome, clayMaterial, can3D } from "./place-light.js";

const GAP = 44, way = (z) => Math.sin(z * .047) * 4.4 + Math.sin(z * .021 + .4) * 3;
const RULES = [[/\b(sea|sail|sailing|lake|boat|beach|ocean|mediterranean|coast|balaton|island|surf)/i, ["lake"]], [/mountain|alps|hik|climb|ski/i, ["peaks"]], [/family|kids|child|together|friends|parent|married/i, ["house", "house", "garden"]], [/home|house|cabin|flat|garden|live|living|farm/i, ["house", "garden"]],
  [/nurse|psycholog|doctor|practice|ward|therap|care|midwife|vet/i, ["work:heart"]], [/electric|mechanic|workshop|master|craft|carpent|engineer|climate|garage/i, ["work:bolt"]], [/teach|school|degree|certificate|exam|universit|professor/i, ["work:school"]], [/design|writ|art|studio|music|film|paint|photo/i, ["work:pencil"]], [/company|founder|startup|business|employees|shop|lead|job|career|work/i, ["work:star"]], [/travel|trip|world|abroad/i, ["kite", "kite"]], [/calm|quiet|slow|peace/i, ["sheep", "sheep"]]];
export const readScene = (text) => { const out = []; for (const [re, k] of RULES) if (re.test(text)) out.push(...k); return [...new Set(out.length ? out : ["house", "garden"])].filter((k, i, a) => !k.startsWith("work") || a.findIndex(q => q.startsWith("work")) === i).slice(0, 4).concat(out.includes("sheep") ? ["sheep"] : []); };

export default {
  id:"future", title:"Walk into your future", about:"Scroll along a path from today's step to 5, 10 and 20 years. The day passes while you walk, and what stands at each stop is read from your own words.",
  states:{ "Lena":{ month:5, between:["Your first real conversation", "A weekly exchange", "Live it in Lisbon"], stops:[{ k:"Today", t:"Order your next coffee in Portuguese", s:"10 minutes. You are here." }, { k:"In 5 years", t:"Working as a child psychologist in Lisbon or Berlin" }, { k:"In 10 years", t:"My own practice and a home with a garden" }, { k:"In 20 years", t:"A calm family life, still travelling every year" }], end:{ t:"It's a long way, and today's part is ten minutes." } },
    "Ádám, autumn":{ month:9, stops:[{ k:"Today", t:"Pack your bag for the next session", s:"5 minutes. You are here." }, { k:"In 5 years", t:"Master electrician certificate" }, { k:"In 10 years", t:"My own workshop with two employees" }, { k:"In 20 years", t:"A family and a house near Lake Balaton" }], end:{ t:"It's a long way, and today's part is five minutes." } } },
  create(env, o) {
    const { host, esc } = env, stops = o.stops, n = stops.length, LEN = GAP * (n - 1) + 60; host.classList.add("fw");
    host.innerHTML = `<div class="fw-pin"></div><div class="fw-text">${stops.map((s, i) => `<section><div class="fw-card"><p class="fw-k">${esc(s.k)}</p><h2>${esc(s.t)}</h2>${s.s ? `<p>${esc(s.s)}</p>` : ""}${i === 0 ? `<p class="fw-hint">Scroll to walk</p>` : ""}</div></section>`).join("")}<section><div class="fw-card fw-end"><h2>${esc(o.end?.t || "It starts today.")}</h2>${o.end?.html || ""}</div></section></div>`;
    const pin = host.querySelector(".fw-pin"), secs = [...host.querySelectorAll("section")]; let prog = 0, seen = -1;
    const read = () => { const r = host.getBoundingClientRect(), max = r.height - innerHeight; const box = host.closest(".lab-phone")?.getBoundingClientRect(); return clamp(box ? (box.top - r.top + host.scrollTop) / Math.max(1, host.scrollHeight - box.height) : -r.top / Math.max(1, max)) * n; };
    const light = (p) => { const L = [.2, .5, .83, .965, .9], i = Math.min(L.length - 2, Math.floor(p)); return lerp(L[i], L[i + 1], clamp(p - i)); };
    const steps = (p) => { const r = Math.round(p), i = Math.abs(p - r) < .34 || p > n - .5 ? Math.min(n, r) : -1; if (i !== seen) { secs.forEach((q, j) => q.classList.toggle("on", j === i)); seen = i; if (i >= 0) env.emit("step", { stop:i }); } };
    if (!can3D()) { pin.classList.add("flat"); const f = () => { const L = lightAt(light(read())), c = (q) => "#" + q.getHexString(); pin.style.background = `linear-gradient(${c(L.top)}, ${c(L.hor)} 58%, #BCD9A0 58%, #8DBB8B)`; steps(read()); }; env.on(document, "scroll", f, { capture:true, passive:true }); return { start:f }; }

    const cv = env.el("canvas", "place-canvas"); cv.setAttribute("aria-hidden", "true"); pin.append(cv);
    const gl = new T.WebGLRenderer({ canvas:cv, antialias:true, powerPreference:"low-power" }); gl.outputColorSpace = T.SRGBColorSpace; gl.shadowMap.enabled = true; gl.shadowMap.type = T.PCFSoftShadowMap; gl.shadowMap.autoUpdate = false;
    const scene = new T.Scene(), cam = new T.PerspectiveCamera(46, 1, .5, 420), hemi = new T.HemisphereLight("#fff", "#fff", 1), sun = new T.DirectionalLight("#fff", 3), fill = new T.DirectionalLight("#fff", .6), junk = new Set(), wind = { value:0 }, clay = clayMaterial(wind), glow = new T.MeshBasicMaterial({ color:"#CBE8F6" });
    scene.add(hemi, sun, sun.target, fill); scene.fog = new T.Fog("#fff", 26, 120); sun.castShadow = true; sun.shadow.mapSize.set(1024, 1024); Object.assign(sun.shadow.camera, { left:-22, right:22, top:22, bottom:-22, near:1, far:90 }); sun.shadow.bias = -.0012; sun.shadow.normalBias = .04;
    const { uniforms:U, dome } = skyDome(); dome.renderOrder = -10; dome.material.fog = false; scene.add(dome);
    const season = seasonOf(o.month ?? 5), ctx = { season }, r = rng(5), G = { winter:["#B9CFB4", "#A7C2AB"], spring:["#C4E0A8", "#ACD29C"], summer:["#BADB9B", "#A2CC90"], autumn:["#DDD39A", "#C9C48C"] }[season].map(c => new T.Color(c));
    const mesh = (g, m = clay, sh = true) => { const q = new T.Mesh(g.build ? g.build() : g, m); q.castShadow = sh; q.receiveShadow = sh; junk.add(q.geometry); return q; };

    /* the land: a valley with a path; each stop has a level clearing on the right */
    const sets = stops.map((s, i) => ({ i, z:-i * GAP, side:i % 2 ? -1 : 1, what:i ? readScene(s.t) : [] })), spot = (s) => [way(s.z - 12) + s.side * 3.7, s.z - 12];
    const lakes = sets.filter(s => s.what.includes("lake")).map(s => [way(s.z - 17) - s.side * 7.4, s.z - 19]);
    function h(x, z) {
      const d = Math.abs(x - way(z)), roll = .35 * Math.sin(z * .11) + .3 * Math.sin(x * .3 + z * .07); let y = roll * smooth(.8, 4, d) + smooth(5, 21, d) * (3.6 + 2.6 * Math.sin(z * .09 + (x > 0 ? 1 : 4)) + 1.6 * Math.sin(x * .21 + z * .13)) + smooth(17, 34, d) * 6;
      for (const s of sets) { const [a, b] = spot(s); y *= smooth(3.6, 8.5, Math.hypot(x - a, z - b)); } for (const [a, b] of lakes) { const q = Math.hypot((x - a) * .85, z - b); y = lerp(-.7, y, smooth(4.4, 7, q)); } return y;
    }
    { const nx = 58, nz = 150, W = 96, p = [], c = [], nn = [], idx = [], q = new T.Color(), path = new T.Color("#EBD3B8"), sand = new T.Color("#F6DFC4"), z0 = 26, L = LEN + 70;
      for (let j = 0; j <= nz; j++) for (let i = 0; i <= nx; i++) { const z = z0 - j / nz * L, u = i / nx * 2 - 1, x = way(z) + Math.sign(u) * Math.abs(u) ** 1.7 * W / 2, y = h(x, z), e = .3, a = h(x - e, z) - h(x + e, z), b = h(x, z - e) - h(x, z + e), l = Math.hypot(a, 2 * e, b); p.push(x, y, z); nn.push(a / l, 2 * e / l, b / l); const d = Math.abs(x - way(z)); q.copy(G[0]).lerp(G[1], .5 + .5 * Math.sin(x * .5 + Math.sin(z * .4) * 1.6)).lerp(path, 1 - smooth(.72, 1.1, d + Math.sin(z * 1.7) * .08)); for (const [k, m] of lakes) q.lerp(sand, 1 - smooth(.7, 1.6, Math.abs(Math.hypot((x - k) * .85, z - m) - 5.4))); c.push(q.r, q.g, q.b); }
      for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) { const a = j * (nx + 1) + i; idx.push(a, a + 1, a + nx + 1, a + 1, a + nx + 2, a + nx + 1); }
      const g = new T.BufferGeometry(); g.setAttribute("position", new T.Float32BufferAttribute(p, 3)); g.setAttribute("normal", new T.Float32BufferAttribute(nn, 3)); g.setAttribute("color", new T.Float32BufferAttribute(c, 3)); g.setAttribute("sway", new T.Float32BufferAttribute(new Float32Array(p.length / 3), 1)); g.setIndex(idx); const land = mesh(g); scene.add(land); }
    const water = new T.MeshLambertMaterial({ color:"#62C3EC" }); junk.add(water); for (const [a, b] of lakes) { const w = new T.Mesh(new T.CircleGeometry(6.4, 36).rotateX(-Math.PI / 2), water); w.scale.x = 1.18; w.position.set(a, -.22, b); w.receiveShadow = true; junk.add(w.geometry); scene.add(w); }

    /* what grows along the way, and what stands at the stops */
    const c = new Clay(), l = new Clay(), movers = [], put = (kind, x, z, ry, g, id, k = 1) => { const y = h(x, z) - .05, q = rng(hash(id)); c.at(x, y, z, ry, k); l.at(x, y, z, ry, k); BUILD[kind](c, l, g, q, ctx); };
    /* a signpost with real words on it */
    function sign(x, z, ry, words, color, k) {
      if (!words) throw new Error("A signpost needs words. Pass the stop's label or a step name.");
      const cn = document.createElement("canvas"); cn.width = 512; cn.height = 208; const q = cn.getContext("2d"); q.fillStyle = color; q.beginPath(); q.roundRect(4, 4, 504, 200, 40); q.fill(); q.fillStyle = color === "#3E6FA3" ? "#fff" : "#1F2A44"; q.textAlign = "center"; q.textBaseline = "middle";
      const w = String(words).split(" "), rows = [""]; let px = 60; q.font = `600 ${px}px Fredoka, sans-serif`; for (const a of w) { const n = rows.at(-1) ? rows.at(-1) + " " + a : a; if (q.measureText(n).width > 440 && rows.at(-1)) rows.push(a); else rows[rows.length - 1] = n; } const r2 = rows.slice(0, 3); if (r2.length > 2) px = 48; q.font = `600 ${px}px Fredoka, sans-serif`; r2.forEach((t, i) => q.fillText(t, 256, 106 + (i - (r2.length - 1) / 2) * px * 1.05, 460));
      const tx = new T.CanvasTexture(cn); tx.colorSpace = T.SRGBColorSpace; tx.anisotropy = 4; const m = new T.Mesh(new T.PlaneGeometry(1.75, .71), new T.MeshBasicMaterial({ map:tx, transparent:true })); junk.add(m.geometry); junk.add(m.material); junk.add(tx); const y = h(x, z);
      c.at(x, y, z, ry, k); c.add(new T.CylinderGeometry(.055, .065, 1.15, 7), "#A9705A", { y:.55 }).add(new T.BoxGeometry(1.52, .5, .06), "#A9705A", { y:1.28, z:-.02 }); m.position.set(x + Math.sin(ry) * .06 * k, y + 1.28 * k, z + Math.cos(ry) * .06 * k); m.rotation.y = ry; m.scale.setScalar(k); signs.push(m); scene.add(m);
    }
    const signs = [];
    const busy = (x, z) => sets.some(s => { const [a, b] = spot(s); return Math.hypot(x - a, z - b) < 4.8; }) || lakes.some(([a, b]) => Math.hypot(x - a, z - b) < 8.2);
    for (let i = 0; i < 190; i++) { const z = 16 - r() * (LEN + 30), d = 2.6 + clamp(-z / (GAP * (n - 1))) * 2.6 + r() ** 1.5 * 17, x = way(z) + (r() < .5 ? -d : d); if (busy(x, z)) continue; const years = clamp(-z / (GAP * (n - 1))); if (i % 5 > 2 && years < .5) { c.at(x, h(x, z), z, r() * 6, 1); c.add(ball(.1, 1), [SUN, "#FFF6EC", "#FFB3A6"][i % 3], { y:.24, sy:.6 }).add(cone(.05, .4, 4), "#7DB57E", { x:.1, y:.14, sway:1 }); continue; } put("tree", x, z, r() * 6, .02 + years * .98, "fw" + i, .62 + years * .85); }
    for (const s of sets) {
      const [a, b] = spot(s); if (!s.i) { sign(way(s.z - 5.5) + 1.55, s.z - 5.5, -.28, "You are here", CORAL, 1); (o.between || []).forEach((t, j) => { const z = -9 - (j + 1) * 7.4, sd = j % 2 ? 1 : -1; sign(way(z) + sd * 1.75, z, -sd * .3, t, ["#3E6FA3", "#F2A93B", CORAL][j % 3], .92); }); put("tree", way(s.z - 7) - 2.3, s.z - 7, 0, 0, "first", .55); continue; }
      const own = s.what.filter(k => k !== "lake" && k !== "peaks"), at = [[0, 0], [.2 * s.side, 3.1], [2.9 * s.side, .6], [2.4 * s.side, 3.4], [3.2 * s.side, -2.6]];
      own.forEach((k, j) => { const [dx, dz] = at[j % at.length], x = a + dx, z = b + dz, id = `s${s.i}${k}${j}`; const [name, emblem] = k.split(":"); ctx.emblem = emblem; if (BUILD[name]) return put(name, x, z, -s.side * .5 + (j ? .3 : 0), .55 + s.i * .15, id, name === "house" ? 1.45 : 1.25);
        const g = new T.Group(); g.position.set(x, h(x, z), z); if (k === "mill") { const m = MOVERS.mill(.9); g.add(mesh(m.still)); const bl = mesh(m.blades); bl.position.set(...m.hub); g.add(bl); g.scale.setScalar(1.7); g.rotation.y = -s.side * .4; movers.push((t, dt) => { bl.rotation.z -= dt * .7; }); }
        if (k === "sheep") { g.add(mesh(MOVERS.sheep(1).still)); g.rotation.y = j * 2.4; } if (k === "kite") { const kt = mesh(new Clay().add(new T.CylinderGeometry(.001, .9, 1.3, 4, 1), j % 2 ? CORAL : SUN, { sz:.08 }), clay, false); g.add(kt); movers.push((t) => { kt.position.set(Math.sin(t * .5 + j) * .6 - s.side * 2, 5.4 + j * .8 + Math.sin(t * .8 + j) * .4, 0); kt.rotation.set(-.2, .3, Math.PI + Math.sin(t * .7 + j) * .25); }); } scene.add(g); });
      if (s.what.includes("lake")) { const [x, z] = lakes[sets.filter(q => q.what.includes("lake")).indexOf(s)]; [[-1.6, .8, 1], [2.2, -1.4, .7]].forEach(([dx, dz, k], j) => { const g = new T.Group(), b2 = MOVERS.boat(j); g.add(mesh(b2.still)); g.add(mesh(new Clay().add(cone(.75, 1.9, 3), j ? SUN : "#FFF6EC", { y:1.7, z:-.3, sx:.12 }))); g.scale.setScalar(k * 1.2); g.position.set(x + dx, -.2, z + dz); g.rotation.y = .8 + j; scene.add(g); movers.push((t) => { g.rotation.z = Math.sin(t * .8 + j) * .05; }); }); }
      if (s.what.includes("peaks")) [[-9, -30, 10], [2, -36, 14], [13, -32, 9]].forEach(([dx, dz, k]) => { const x = way(s.z) + dx, z = s.z + dz; c.at(x, 2, z, dx, 1).add(cone(k * .85, k, 7), "#9FA9CB", { y:k * .45 }).add(cone(k * .3, k * .35, 7), "#FFFFFF", { y:k * .79 }); });
      put("lamp", way(s.z - 8.5) + s.side * 1.55, s.z - 8.5, 0, .5, "l" + s.i, 1.1); sign(way(s.z - 7) - s.side * 2.05, s.z - 7, s.side * .3, stops[s.i].k, CORAL, 1);
    }
    put("home", way(9) - 3.4, 8.5, .5, 1, "home", 1.2); scene.add(mesh(c)); if (!l.empty) scene.add(mesh(l, glow, false));
    const clouds = new T.Group(); for (let i = 0; i < 11; i++) { const q = new Clay(); [[0, 0, 1], [1, -.1, .7], [-1, -.12, .75], [.4, .4, .7]].forEach(([a, b, s]) => q.add(ball(s, 2), "#FFFFFF", { x:a, y:b, sy:.7 })); const m = mesh(q, clay, false); m.scale.setScalar(1.6 + r() * 1.6); m.position.set((r() - .5) * 90, 15 + r() * 9, 10 - i / 11 * (LEN + 60)); clouds.add(m); } scene.add(clouds);

    let W = 1, H = 1, p = 0, lastS = -1, lastZ = 99;
    function draw(t) {
      const s = light(p), L = lightAt(s), turn = smooth(n - 1 + .18, n - .12, p), z = -Math.min(p, n - 1) * GAP; U.top.value.copy(L.top); U.hor.value.copy(L.hor); U.sunC.value.copy(L.sun); U.night.value = L.night; U.day.value = 1; U.veil.value = 0; U.t.value = t; wind.value = t;
      const D = sunDir(s).v; hemi.color.copy(L.up); hemi.groundColor.copy(L.down); hemi.intensity = L.ai * lerp(.82, 1.12, smooth(.7, .95, s)); sun.color.copy(L.sun); sun.intensity = L.si * lerp(.8, 1, smooth(.7, .95, s)); fill.color.copy(L.up); fill.intensity = .5 + smooth(.8, 1, s) * .8; scene.fog.color.copy(L.hor); signs.forEach(m => m.material.color.setScalar(lerp(1, .82, smooth(.86, .97, s)))); glow.color.set("#BFE3F4").lerp(new T.Color("#FFDC7A"), smooth(.86, .95, s));
      // walking, then at the end rising and looking back over the whole way
      const x = way(z + 7), y = 2.35 + h(way(z + 7), z + 7) * .2, sway = env.reduced ? 0 : Math.sin(t * .6) * .05, a = lerp(0, Math.PI, turn), up = turn * 12, ez = z + 7 - turn * 30, ex = lerp(x, way(ez) - 1.5, turn);
      cam.position.set(ex, y + up + sway, ez); const ahead = 15, lx = lerp(way(z - 9), way(ez + 24), turn), lz = ez - Math.cos(a) * ahead, ly = y + up + (H > W ? 1.05 : .4) - turn * 4.6; cam.lookAt(lerp(ex + Math.sin(a) * 9, lx, Math.abs(Math.cos(a))), ly, lz); cam.aspect = W / H; cam.setViewOffset(W, H, W > 900 ? W * .16 : 0, H > W ? H * .1 : 0, W, H); cam.updateProjectionMatrix();
      const e = Math.max(.02, D.y), hz = Math.hypot(D.x, D.z) || 1; U.dir.value.set(lerp(D.x, -.35, turn), e, D.z / hz).normalize(); U.line.value = -.02; dome.position.copy(cam.position); fill.position.set(ex - 6, 14, ez + 16);
      if (Math.abs(s - lastS) > .004 || Math.abs(z - lastZ) > 1.2) { lastS = s; lastZ = z; const v = new T.Vector3(D.x, Math.max(D.y, .2), D.z).normalize().multiplyScalar(40); sun.target.position.set(way(z - 8), 0, z - 8 + turn * 12); sun.position.copy(sun.target.position).add(v); sun.target.updateMatrixWorld(); gl.shadowMap.needsUpdate = true; }
      gl.render(scene, cam);
    }
    const size = () => { W = pin.clientWidth; H = pin.clientHeight; gl.setPixelRatio(Math.min(devicePixelRatio || 1, W > 900 ? 1.5 : 2)); gl.setSize(W, H, false); draw(0); };
    env.onResize(size); const go = () => { prog = read(); steps(prog); if (env.reduced) { p = Math.round(prog); draw(0); } }; env.on(document, "scroll", go, { capture:true, passive:true });
    return { start() { size(); go(); p = prog; draw(0); if (!env.reduced) env.loop((dt, t) => { p += (prog - p) * (1 - Math.exp(-dt * 5)); movers.forEach(f => f(t, dt)); clouds.children.forEach(q => { q.position.x += dt * .3; if (q.position.x > 48) q.position.x = -48; }); draw(t); }, 40); }, get info() { return { calls:gl.info.render.calls, triangles:gl.info.render.triangles }; }, poster(w = 700) { draw(0); const q = document.createElement("canvas"); q.width = w; q.height = Math.round(w * H / W); q.getContext("2d").drawImage(cv, 0, 0, q.width, q.height); return q.toDataURL("image/webp", .7); },
      destroy() { junk.forEach(g => g.dispose()); gl.dispose(); gl.forceContextLoss(); } };
  },
};
