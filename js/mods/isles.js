/* Your goals as small islands around the big one. A bridge leads to each: its posts are all there from the start, the planks come with every step you walk.
   Nothing here ever breaks, sinks or fades. A finished path has a finished bridge and a light in the window. */
import { BoxGeometry, CanvasTexture, ConeGeometry, CylinderGeometry, Group, IcosahedronGeometry, LatheGeometry, Mesh, SphereGeometry, SRGBColorSpace, Sprite, SpriteMaterial, Vector2 } from "../../vendor/three.js";
import { BUILD, Clay, CORAL, CREAM, DARKWOOD, INK, SKY, SUN, WOOD, hash, rng } from "./place-things.js";
const AT = [.62, -.62, 2.5, -2.5, 1.56, -1.56]; // where they lie, seen from the front: angle from the viewer's side
const G = { winter:["#B9CFB4", "#FBFCFF"], spring:["#B8D89F"], summer:["#AFD394"], autumn:["#D3CC96"] };
const box = (w, h, d) => new BoxGeometry(w, h, d), cyl = (a, b, h, n = 9) => new CylinderGeometry(a, b, h, n), cone = (r, h, n = 9) => new ConeGeometry(r, h, n), ball = (r) => new IcosahedronGeometry(r, 2);
/* What a goal looks like as a landscape. put(x, y, z, turn, size) sets the spot, c takes shapes, l takes lights.
   n is how many steps the way has, cur how many are walked, pct how far it is in all. What is done is built, what is ahead is only marked out. */
const FORMS = {
  /* a mountain with a trail that winds up to the flag */
  mountain({ put, c, l, n, cur, part, pct, green }) {
    put(0, .3, 0); c.add(cone(2, 1.5, 11), green, { y:.55 }).add(cone(1.62, 3.3, 9), "#B7A5A3", { y:1.55, ry:.4 }).add(cone(.95, 1.9, 7), "#A89694", { x:-1.05, y:.95, z:-.25, ry:1 }).add(cone(.56, 1.12, 9), "#FFFFFF", { y:2.68, ry:.4 }).add(cone(.3, .56, 7), "#FFFFFF", { x:-1.05, y:1.64, z:-.25, ry:1 });
    const at = (u) => { const a = 1.1 - u * 7.4, r = 1.78 * (1 - u) + .07; return [Math.sin(a) * r, .42 + u * 2.78, Math.cos(a) * r, a]; }, N = 46;
    for (let i = 0; i < N; i++) { const u = i / N, [x, y, z, a] = at(u); put(x, y, z, a); c.add(box(.3, .07, .17), u <= pct ? SUN : "#EADFD9", { z:.03 }); }
    for (let i = 1; i < n; i++) { const [x, y, z, a] = at(i / n); put(x * 1.1, y - .02, z * 1.1, a); if (i <= cur) { c.add(cone(.19, .3, 4), CORAL, { y:.18, ry:.78 }); l.add(ball(.05), "#fff", { y:.1, z:.17 }); } else c.add(cyl(.02, .02, .3, 5), DARKWOOD, { y:.15 }); }
    const [x, y, z] = at(Math.min(.985, pct)); put(x * 1.14, y, z * 1.14); c.add(cyl(.07, .1, .26, 8), CORAL, { y:.2 }).add(ball(.085), "#C68B63", { y:.42 }); return [0, 3.5];
  },
  /* a hill with a staircase, one step for each part, and a library with a view on top */
  stairs({ put, c, l, n, cur, green, ctx }) {
    const k = Math.min(8, n), d = 2.5 / k, h = 1.7 / k; put(0, .25, -.35); c.add(new SphereGeometry(1.75, 18, 10), green, { sy:.98, sz:.92, y:-.12 });
    for (let i = 0; i < k; i++) { put(0, .4, 1.62 - i * d); const on = i < cur; c.add(box(1.15, h * (i + 1), d * 1.02), on ? CREAM : "#D8CBD5", { y:h * (i + 1) / 2 }); if (on) { c.add(box(1.17, .05, d * .3), SUN, { y:h * (i + 1) + .02, z:d * .36 }); for (const s of [-.68, .68]) { c.add(cyl(.02, .02, .3, 5), DARKWOOD, { x:s, y:h * (i + 1) + .1 }); l.add(ball(.055), "#fff", { x:s, y:h * (i + 1) + .28 }); } } }
    put(0, 1.42, -.72, 0, .62); BUILD.pavilion(c, l, .9, () => .4, ctx); return [0, 3.2];
  },
  /* fields in terraces; each one ripens when it is reached, and the tree on top grows with them */
  terraces({ put, c, l, pct, green, ctx }) {
    [[2.05, .3], [1.58, .62], [1.1, .94], [.62, 1.26]].forEach(([r, y], i) => { put(0, y, 0); const ripe = pct >= (i + 1) / 4 - .001, now = !ripe && pct > i / 4; c.add(cyl(r, r + .07, .34, 22), "#E7D3BD").add(cyl(r - .04, r - .04, .05, 22), ripe ? "#F3C64B" : green, { y:.18 }); const m = Math.round(r * 13), g = ripe ? m : now ? Math.round(m * (pct * 4 - i)) : 0; for (let j = 0; j < g; j++) { const a = j / m * 6.283, q = r - .2; put(Math.cos(a) * q, y + .2, Math.sin(a) * q); c.add(cone(.055, .27, 5), j % 3 ? "#F2B52E" : SUN, { y:.13, sway:.6 }); } });
    put(0, 1.4, 0, 0, .55 + pct * .75); BUILD.tree(c, l, .2 + pct * .8, () => .4, ctx); return [0, 3.3];
  },
  /* a bay with a quay and a ship; it hoists its sails when there is a date */
  harbour({ put, c, l, n, cur, pct, extra }) {
    put(-.2, .42, -.6); c.add(ball(1.05), "#C9BFA5", { sy:.5 }); for (const [x, z, k] of [[-1.2, .2, 1], [-.5, -1.3, 1.2], [.7, -1.2, .9], [1.3, -.2, .75]].slice(0, 2 + Math.round(pct * 2))) { put(x, .35, z, x * 3, k); for (let i = 0; i < 5; i++) c.add(cyl(.05, .06, .34, 6), WOOD, { x:i * i * .018, y:.15 + i * .3, rz:-i * .05 }); for (let i = 0; i < 7; i++) c.add(cone(.09, .85, 4), "#6FAE76", { x:.3 + Math.cos(i * .9) * .34, y:1.58, z:Math.sin(i * .9) * .34, rx:Math.sin(i * .9) * 1.9, rz:-Math.cos(i * .9) * 1.9, sway:1 }); }
    put(.1, .2, 1.7); c.add(box(.62, .08, 1.9), WOOD, { y:.16, z:.3 }); for (const z of [-.4, .4, 1.1]) for (const x of [-.27, .27]) c.add(cyl(.05, .05, .8, 6), DARKWOOD, { x, y:-.1, z }); for (let i = 0; i < Math.min(5, cur); i++) c.add(box(.24, .2, .24), [CORAL, SUN, "#3E6FA3"][i % 3], { x:i % 2 ? .13 : -.13, y:.3 + (i > 1 ? .2 : 0), z:-.1 + i * .16 });
    put(1.15, .02, 2.25, .5); c.add(new SphereGeometry(.62, 14, 8, 0, 6.283, 1.57, 1.57), "#FFFFFF", { y:.34, sz:1.75, sx:.72 }).add(box(.78, .05, 1.9), WOOD, { y:.35 }).add(box(.9, .1, 2), CORAL, { y:.29, sx:.96, sz:.98 }).add(cyl(.035, .045, 2.1, 7), DARKWOOD, { y:1.3 }); if (extra) c.add(cone(.62, 1.5, 3), CREAM, { x:.05, y:1.5, z:.42, sx:.14, ry:0 }).add(cone(.4, 1, 3), SKY, { x:-.02, y:1.3, z:-.42, sx:.14 }); else c.add(cyl(.05, .05, 1.1, 6), CREAM, { y:1.1, z:.4, rx:1.57 }); l.add(ball(.07), "#fff", { y:.62, z:-.7 }); return [0, 2.9];
  },
  /* houses around a square: one for every step towards people */
  village({ put, c, l, n, cur, r, ctx }) {
    put(0, .42, 0); c.add(cyl(.62, .62, .06, 18), "#FBEBDA").add(cyl(.24, .27, .24, 10), "#CDBCC4", { y:.12 }).add(cyl(.18, .18, .06, 10), SKY, { y:.24 }); for (let i = 0; i < n; i++) { const a = i / n * 6.283 + .4, x = Math.sin(a) * 1.5, z = Math.cos(a) * 1.5; put(x, .4, z, a + Math.PI, .62); if (i <= cur) BUILD.house(c, l, i < cur ? .9 : .25, r, ctx); else c.add(box(1.1, .1, .9), "#E3D3C6", { y:.05 }); } return [0, 2.5];
  },
  /* a small town by the water: what is done is lit, what comes next is a foundation */
  town({ put, c, l, n, cur, part }) {
    const spots = [[-.95, .75, .9], [.05, 1.05, 1.15], [1, .55, 1.5], [-.75, -.4, 1.75], [.35, -.25, 2.15], [1.1, -.85, 1.35], [-.2, -1.2, 1.6]]; for (let i = 0; i < Math.min(7, n); i++) { const [x, z, h] = spots[i], q = i < cur ? 1 : i === cur ? .22 + part * .6 : .08, H = h * q; put(x, .4, z); c.add(box(.62, H, .62), i < cur ? [CREAM, "#FFE4DC", "#E4F3FB", "#FFF0C2"][i % 4] : "#DCCFD6", { y:H / 2 }); if (i < cur) { c.add(box(.7, .1, .7), [CORAL, "#3E6FA3", SUN][i % 3], { y:H + .05 }); for (let y = .28; y < H - .12; y += .34) for (const w of [-.15, .15]) l.add(box(.13, .16, .03), "#fff", { x:w, y, z:.32 }); } else if (i === cur) c.add(cyl(.025, .03, h + .5, 5), SUN, { x:.42, y:(h + .5) / 2 }).add(box(.95, .05, .05), SUN, { x:.1, y:h + .4 }); } return [0, 2.9];
  },
  /* a stage in the open air with a string of lamps, one for every step */
  stage({ put, c, l, n, cur }) {
    put(0, .38, -.35); c.add(cyl(1.25, 1.35, .28, 24), WOOD, { y:.14 }).add(new SphereGeometry(1.25, 20, 12, 0, Math.PI, 0, 1.57), CORAL, { y:.26, ry:Math.PI, sz:.95 }).add(new SphereGeometry(1.17, 20, 12, 0, Math.PI, 0, 1.57), "#FFE1DB", { y:.26, ry:Math.PI, sz:.9, z:.02 }).add(cyl(.02, .02, .7, 6), INK, { y:.62, z:.25 }).add(ball(.06), INK, { y:.98, z:.25 }).add(box(.3, .42, .3), "#3E6FA3", { x:.6, y:.48, z:.05 });
    for (const s of [-1.7, 1.7]) { put(s, .3, 1.15); c.add(cyl(.03, .04, 1.5, 6), DARKWOOD, { y:.75 }); } for (let i = 0; i < n; i++) { const u = (i + .5) / n, x = -1.7 + 3.4 * u, y = 1.72 - Math.sin(u * Math.PI) * .38; put(x, y, 1.15); i < cur ? l.add(ball(.1), "#fff") : c.add(ball(.06), "#B9AAB6"); } for (const [x, z] of [[-.9, 1.3], [-.3, 1.5], [.3, 1.5], [.9, 1.3]]) { put(x, .36, z + .35); c.add(box(.42, .1, .2), WOOD, { y:.12 }); } return [0, 2.6];
  },
  /* a workshop with flags for what is finished */
  workshop({ put, c, l, n, cur, pct, r, ctx }) { put(-.35, .4, -.35, .25, 1.05); BUILD.house(c, l, .3 + pct * .7, () => .3, ctx); for (let i = 0; i < n; i++) { const a = -1 + i / Math.max(1, n - 1) * 2.4; put(Math.sin(a) * 1.75, .32, Math.cos(a) * 1.75); c.add(cyl(.025, .03, i < cur ? 1.15 : .5, 6), DARKWOOD, { y:i < cur ? .57 : .25 }); if (i < cur) c.add(box(.42, .27, .03), [CORAL, SUN, "#3E8FD0", "#4DA086"][i % 4], { x:.22, y:1, sway:1 }); } return [0, 2.7]; },
  /* lanterns on a winding way: every step is one more light */
  lanterns({ put, c, l, n, cur, green, ctx }) { put(0, .25, 0); c.add(new SphereGeometry(1.7, 18, 10), green, { sy:.72 }); const k = n * 2; for (let i = 0; i < k; i++) { const u = i / k, a = 1 - u * 5.4, q = 1.62 * (1 - u * .86), y = .3 + Math.sqrt(Math.max(0, 1 - (q / 1.72) ** 2)) * 1.2; put(Math.sin(a) * q, y, Math.cos(a) * q); c.add(cyl(.028, .04, .52, 6), DARKWOOD, { y:.26 }); i < cur * 2 ? l.add(ball(.13), "#fff", { y:.62, sy:1.2 }) : c.add(ball(.09), "#CDBFCB", { y:.58, sy:1.2 }); } put(0, 1.42, 0, .3, .5); BUILD.house(c, l, .8, () => .6, ctx); return [0, 2.7]; },
  /* a pond with a grove that fills up, tree by tree */
  grove({ put, c, l, n, cur, part, r, ctx }) { put(.25, .44, .35); c.add(cyl(.85, .8, .05, 22), SKY, { sx:1.15 }).add(cyl(.95, .98, .04, 22), "#F9E2C6", { y:-.02, sx:1.13 }); const k = n * 2; for (let i = 0; i < k; i++) { const a = 1.9 + i / k * 5, q = 1.5 + (i % 2) * .32; put(Math.sin(a) * q + .1, .38, Math.cos(a) * q, i); if (i < cur * 2 + Math.round(part * 2)) BUILD.tree(c, l, .3 + (i % 3) * .14, r, ctx); else c.add(cyl(.02, .025, .26, 5), WOOD, { y:.13 }).add(ball(.05), "#8CC48A", { y:.28 }); } return [0, 2.4]; },
};
export function isles(list, { R, wob, clay, glow, season, snow }) {
  const group = new Group(), tags = new Group(), spots = new Map(), junk = [], c = new Clay(), l = new Clay(), ctx = { season, snow }, D = R + 5.9;
  list.forEach((p, i) => {
    const a = AT[i % 6], x = Math.sin(a) * D, z = Math.cos(a) * D, pct = Math.min(1, (p.cur + p.part) / p.n), full = p.cur >= p.n, r = rng(hash(p.id)), top = .62;
    c.at(x, 0, z, r() * 6); const ring = (pts, color) => c.add(new LatheGeometry(pts.map(q => new Vector2(...q)), 22), color);
    ring([[2.75, -.4], [2.45, .06], [1.9, .3], [1.2, .42], [.01, .44]], "#F9E2C6"); const g = .7 + pct * 1.25; ring([[g + .25, .2], [g, .5], [g * .5, top], [.01, top + .04]], G[season][snow ? 1 : 0] || G[season][0]);
    const green = G[season][snow ? 1 : 0] || G[season][0], ca = Math.cos(a), sa = Math.sin(a), put = (px, py, pz, ry = 0, k = 1) => { const wx = x + px * ca + pz * sa, wz = z - px * sa + pz * ca; c.at(wx, py, wz, a + ry, k); l.at(wx, py, wz, a + ry, k); }, F = FORMS[p.form] || FORMS.grove; // it looks away from the big island, towards whoever stands in front of it
    const [, high] = F({ put, c, l, n:p.n, cur:Math.min(p.cur, p.n), part:p.part, pct, full, r, green, ctx, extra:p.extra });
    // the bridge, one part for every step
    const ta = Math.atan2(z, x), r0 = R * wob(ta) * 1.0, r1 = D - 2.35, n = p.n, len = (r1 - r0) / n; for (let s = 0; s <= n; s++) { const q = r0 + len * s, y = .34 + Math.sin(s / n * Math.PI) * .42; for (const w of [-.42, .42]) { c.at(Math.cos(ta) * q - Math.sin(ta) * w, 0, Math.sin(ta) * q + Math.cos(ta) * w); c.add(new CylinderGeometry(.075, .085, y + 1, 6), DARKWOOD, { y:(y - 1) / 2 + .3 }); } }
    const planks = 5; for (let s = 0; s < n; s++) { const have = s < p.cur ? planks : s === p.cur ? Math.floor(p.part * planks) : 0; for (let q = 0; q < have; q++) { const u = (s + (q + .5) / planks) / n, d = r0 + (r1 - r0) * u, y = .38 + Math.sin(u * Math.PI) * .42; c.at(Math.cos(ta) * d, y, Math.sin(ta) * d, -ta); c.add(new CylinderGeometry(.5, .5, .09, 4, 1).rotateY(Math.PI / 4), (s + q) % 2 ? WOOD : "#B98067", { sx:len / planks / .82, sz:1.25 }); } }
    // its name, always turned to you
    const cv = document.createElement("canvas"), w = 420, h = 132; cv.width = w; cv.height = h; const X = cv.getContext("2d"), name = p.label.length > 24 ? p.label.slice(0, 23) + "…" : p.label; X.font = "600 46px Fredoka, sans-serif"; const tw = Math.min(w - 20, Math.max(X.measureText(name).width + 60, 190)); X.fillStyle = "#fff"; X.beginPath(); X.roundRect((w - tw) / 2, 6, tw, h - 12, 44); X.fill(); X.fillStyle = "#1F2A44"; X.textAlign = "center"; X.fillText(name, w / 2, 62, w - 50); X.font = "800 29px Nunito, sans-serif"; X.fillStyle = "#46506B"; X.fillText(full ? "all the way" : `${p.cur} of ${p.n}`, w / 2, 102);
    const tx = new CanvasTexture(cv); tx.colorSpace = SRGBColorSpace; const m = new SpriteMaterial({ map:tx, transparent:true, depthTest:false }), sp = new Sprite(m); sp.scale.set(7.4, 7.4 * h / w, 1); sp.position.set(x + Math.sin(a) * 3.9, .75, z + Math.cos(a) * 3.9); /* on the far side of the island, so the bridge stays free */ sp.renderOrder = 9; tags.add(sp); junk.push(tx, m);
    spots.set(p.id, { x, z, y:high * .55, a });
  });
  const put = (k, mat, shadow) => { if (k.empty) return; const g = k.build(), m = new Mesh(g, mat); m.castShadow = m.receiveShadow = shadow; junk.push(g); group.add(m); }; put(c, clay, false); put(l, glow, false);
  group.add(tags); return { group, tags, spots, dispose:() => junk.forEach(q => q.dispose()) };
}
