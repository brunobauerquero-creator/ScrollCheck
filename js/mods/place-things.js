/* What the place is made of. Every thing is a few chunky shapes with colours baked in, merged into one mesh, so a full island stays cheap to draw.
   Each builder gets g, the growth from 0 (just set down) to 1 (grown), so time alone makes things bigger. */
import { BoxGeometry, BufferGeometry, CapsuleGeometry as T_Capsule, Color, ConeGeometry, CylinderGeometry, Euler, Float32BufferAttribute, IcosahedronGeometry, LatheGeometry, Matrix4, Quaternion, SphereGeometry, TorusGeometry, Vector2, Vector3 } from "../../vendor/three.js";

export const INK = "#2A3560", CORAL = "#FF6F59", SUN = "#FEC601", SKY = "#66C7F4", CREAM = "#FFF6EC", WOOD = "#A9705A", DARKWOOD = "#7A4B45";
const FOLIAGE = {
  winter:["#4F9A8B","#3F8580","#7FB59E","#5CA38F"], spring:["#6DBB8A","#4FA383","#FFA9A0","#8FCB92"],
  summer:["#4DAA86","#3B9080","#77C08A","#5FB38C"], autumn:["#FF8A5C","#F6B03C","#4F9A85","#E8694F"],
};
export const seasonOf = (month) => month < 2 || month === 11 ? "winter" : month < 5 ? "spring" : month < 8 ? "summer" : "autumn";
export const rng = (seed) => { let a = seed >>> 0; return () => { a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; };
export const hash = (s) => { let h = 2166136261; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; };

/* collects shapes into one geometry; sway marks what the wind moves */
export class Clay {
  constructor() { this.p = []; this.n = []; this.c = []; this.s = []; this.base = new Matrix4(); }
  at(x, y, z, ry = 0, k = 1) { this.base = new Matrix4().compose(new Vector3(x, y, z), new Quaternion().setFromEuler(new Euler(0, ry, 0)), new Vector3(k, k, k)); return this; }
  add(geo, color, { x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, sx = 1, sy = 1, sz = 1, s = 1, sway = 0 } = {}) {
    const g = geo.index ? geo.toNonIndexed() : geo;
    const m = new Matrix4().compose(new Vector3(x, y, z), new Quaternion().setFromEuler(new Euler(rx, ry, rz)), new Vector3(sx * s, sy * s, sz * s)).premultiply(this.base);
    g.applyMatrix4(m);
    const c = new Color(color), pos = g.attributes.position, nor = g.attributes.normal;
    for (let i = 0; i < pos.count; i++) { this.p.push(pos.getX(i), pos.getY(i), pos.getZ(i)); this.n.push(nor.getX(i), nor.getY(i), nor.getZ(i)); this.c.push(c.r, c.g, c.b); this.s.push(sway); }
    g.dispose(); if (g !== geo) geo.dispose();
    return this;
  }
  build() {
    const g = new BufferGeometry();
    g.setAttribute("position", new Float32BufferAttribute(this.p, 3)); g.setAttribute("normal", new Float32BufferAttribute(this.n, 3));
    g.setAttribute("color", new Float32BufferAttribute(this.c, 3)); g.setAttribute("sway", new Float32BufferAttribute(this.s, 1));
    return g;
  }
  get empty() { return !this.p.length; }
}
const box = (w, h, d) => new BoxGeometry(w, h, d), ball = (r, d = 2) => new IcosahedronGeometry(r, d), cyl = (a, b, h, n = 10) => new CylinderGeometry(a, b, h, n), cone = (r, h, n = 10) => new ConeGeometry(r, h, n);
/* a gabled roof: a three-sided prism lying on its side */
const roof = (w, h, d) => { const g = new CylinderGeometry(1, 1, 1, 3, 1); g.rotateX(Math.PI / 2); g.rotateZ(Math.PI); g.scale(w / 1.732, h / 1.5, d); return g; };

/* ------------------------------------------------------------ things that stand still (c = clay, l = lights that glow at night) */
export const BUILD = {
  tree(c, l, g, r, ctx) {
    const pal = FOLIAGE[ctx.season], k = .52 + g * .86, col = pal[Math.floor(r() * pal.length)], kind = Math.floor(r() * 3);
    const h = 1.5 * k;
    c.add(cyl(.08 * k, .13 * k, h, 7), DARKWOOD, { y:h / 2 });
    if (kind === 0) [[.78, 0], [.6, .55], [.4, 1.02]].forEach(([q, y]) => c.add(cone(q * k, .95 * k, 9), col, { y:h * .75 + (y + .3) * k, sway:.5 + y, ry:r() * 3 }));
    else if (kind === 1) { c.add(ball(.78 * k), col, { y:h + .42 * k, sy:.94, sway:.7 }); c.add(ball(.5 * k), col, { x:.46 * k, y:h + .1 * k, z:.18 * k, sway:.6 }); c.add(ball(.44 * k), col, { x:-.44 * k, y:h + .2 * k, z:-.1 * k, sway:.6 }); }
    else c.add(ball(.62 * k), col, { y:h + .62 * k, sy:1.75, sway:1 });
    if (ctx.season === "winter" && ctx.snow) c.add(ball(.42 * k), "#FFFFFF", { y:h + (kind === 2 ? 1.45 : .95) * k, sy:.42, sway:.8 });
  },
  house(c, l, g, r) {
    const wall = [CREAM, "#FFE4DC", "#E4F3FB", "#FFF0C2"][Math.floor(r() * 4)], rc = [CORAL, "#3E6FA3", "#F2A93B", CORAL][Math.floor(r() * 4)], k = .64 + g * .33, two = g > .4;
    const h = two ? 1.5 : .95;
    c.add(box(1.25 * k, h * k, 1.05 * k), wall, { y:h * k / 2 }).add(roof(1.62 * k, .72 * k, 1.28 * k), rc, { y:h * k + .23 * k });
    c.add(box(.28 * k, .5 * k, .06), INK, { x:-.28 * k, y:.25 * k, z:.53 * k });
    l.add(box(.3 * k, .3 * k, .05), "#fff", { x:.27 * k, y:.5 * k, z:.53 * k });
    if (two) { l.add(box(.24 * k, .26 * k, .05), "#fff", { x:-.28 * k, y:1.05 * k, z:.53 * k }); l.add(box(.24 * k, .26 * k, .05), "#fff", { x:.27 * k, y:1.05 * k, z:.53 * k }); }
    l.add(box(.05, .28 * k, .3 * k), "#fff", { x:.63 * k, y:.5 * k });
    if (g > .2) c.add(box(.2 * k, .5 * k, .2 * k), "#C9584A", { x:.34 * k, y:(h + .62) * k, z:-.2 * k });
    if (g > .75) { c.add(box(.8 * k, .62 * k, .8 * k), wall, { x:-.95 * k, y:.31 * k, z:-.05 }).add(roof(1.02 * k, .42 * k, .95 * k), rc, { x:-.95 * k, y:.76 * k, z:-.05 }); }
  },
  garden(c, l, g, r, ctx) {
    c.add(box(1.7, .16, 1.15), "#9C6650", { y:.06 });
    for (let i = 0; i < 3; i++) for (let j = 0; j < 4; j++) {
      const x = -.6 + j * .4, z = -.36 + i * .36, up = Math.max(0, Math.min(1, g * 2.2 - (i * 4 + j) * .06)), h = .14 + up * .55;
      c.add(cyl(.025, .03, h, 5), "#4F9A6B", { x, y:.12 + h / 2, z, sway:.4 });
      if (up > .5) { c.add(ball(.13, 1), [SUN, CORAL, "#FFF6EC"][i], { x, y:.16 + h, z, sy:.6, sway:.5 }); c.add(ball(.05, 0), DARKWOOD, { x, y:.23 + h, z, sway:.5 }); }
      else c.add(ball(.08, 1), "#67B07C", { x, y:.14 + h, z, sway:.4 });
    }
  },
  lamp(c, l, g) {
    const h = .95 + g * .85;
    c.add(cyl(.045, .07, h, 7), INK, { y:h / 2 }).add(cyl(.16, .2, .1, 8), INK, { y:.05 }).add(cone(.24, .2, 8), INK, { y:h + .36 });
    l.add(ball(.17, 1), "#fff", { y:h + .16 });
  },
  cairn(c, l, g, r) {
    const n = 3 + Math.round(g * 3); let y = 0;
    for (let i = 0; i < n; i++) { const s = .46 - i * .062; c.add(ball(s, 1), ["#B9B3CC","#D6CEDD","#9FA3C4","#E6DBE4"][i % 4], { y:y + s * .5, sy:.55, ry:r() * 3, x:(r() - .5) * .08, z:(r() - .5) * .08 }); y += s * .98; }
  },
  pavilion(c, l, g) {
    const k = .8 + g * .3;
    c.add(cyl(.98 * k, 1.05 * k, .18, 20), "#EADFE8", { y:.09 });
    for (let i = 0; i < 6; i++) { const a = i / 6 * Math.PI * 2; c.add(cyl(.07, .07, 1.1 * k, 7), CREAM, { x:Math.cos(a) * .76 * k, y:.18 + .55 * k, z:Math.sin(a) * .76 * k }); }
    c.add(cone(1.12 * k, .62 * k, 20), SKY, { y:.2 + 1.4 * k }).add(ball(.11, 1), SUN, { y:.2 + 1.76 * k });
    l.add(ball(.13, 1), "#fff", { y:.95 * k });
  },
  /* where everyone starts: your own small house, a jetty and the lighthouse */
  home(c, l) {
    c.add(box(1.5, 1.05, 1.2), CREAM, { y:.52 }).add(roof(2, .92, 1.5), CORAL, { y:1.34 }).add(box(.24, .62, .24), "#C9584A", { x:.42, y:1.72, z:-.2 });
    c.add(box(.34, .64, .06), "#3E6FA3", { x:-.36, y:.33, z:.61 }).add(box(.6, .08, .34), "#EADFE8", { x:-.36, y:.04, z:.76 });
    l.add(box(.4, .38, .05), "#fff", { x:.32, y:.6, z:.61 }); l.add(box(.05, .34, .4), "#fff", { x:.76, y:.6 });
    l.add(cyl(.14, .14, .05, 12), "#fff", { y:1.34, z:.76, rx:Math.PI / 2 });
    c.add(box(.52, .06, .08), CORAL, { x:.32, y:.38, z:.65 });
  },
  lighthouse(c, l) {
    [["#FFF6EC", .62, .56, .8, .4], [CORAL, .56, .5, .8, 1.2], ["#FFF6EC", .5, .44, .8, 2], [CORAL, .44, .39, .7, 2.75]].forEach(([col, b, t, h, y]) => c.add(cyl(t, b, h, 18), col, { y }));
    c.add(cyl(.56, .5, .12, 18), INK, { y:3.15 }).add(cyl(.05, .05, .5, 6), INK, { x:.3, y:3.42 }).add(cyl(.05, .05, .5, 6), INK, { x:-.3, y:3.42 }).add(cone(.46, .42, 18), INK, { y:3.86 }).add(ball(.08, 1), SUN, { y:4.1 });
    c.add(box(.26, .5, .08), INK, { y:.26, z:.6 });
    l.add(cyl(.25, .25, .42, 12), "#fff", { y:3.42 });
  },
  jetty(c) {
    for (let i = 0; i < 7; i++) c.add(box(.9, .08, .3), i % 2 ? "#C98F74" : "#BC8068", { y:.34, z:i * .36 });
    [[0, .1], [0, 2.1]].forEach(([, z]) => { c.add(cyl(.07, .07, 1.3, 7), DARKWOOD, { x:.4, y:0, z }); c.add(cyl(.07, .07, 1.3, 7), DARKWOOD, { x:-.4, y:0, z }); });
  },
  /* a place of work: the same house shape, told apart by what is on its roof */
  work(c, l, g, r, ctx) {
    const e = ctx.emblem || "star", wall = { heart:"#FFFFFF", bolt:"#FFF0C2", school:"#FFE4DC", pencil:"#E4F3FB", star:CREAM }[e], top = { heart:CORAL, bolt:"#3E6FA3", school:CORAL, pencil:"#3E6FA3", star:SUN }[e];
    c.add(box(2.3, 1.15, 1.4), wall, { y:.57 }).add(box(2.5, .16, 1.6), top, { y:1.22 }).add(box(.5, .8, .06), INK, { y:.4, z:.71 }).add(box(1, .1, .5), "#EADFE8", { y:.05, z:.95 });
    [-.78, .78].forEach(x => l.add(box(.46, .5, .05), "#fff", { x, y:.66, z:.71 })); c.add(cyl(.05, .05, .5, 6), INK, { y:1.5 });
    if (e === "heart") c.add(ball(.25, 2), CORAL, { x:-.17, y:2.06 }).add(ball(.25, 2), CORAL, { x:.17, y:2.06 }).add(cone(.37, .46, 14), CORAL, { y:1.8, rx:Math.PI });
    else if (e === "bolt") c.add(box(.2, .5, .12), SUN, { x:.08, y:2.14, rz:-.42 }).add(box(.42, .15, .12), SUN, { y:1.98, rz:.12 }).add(box(.2, .5, .12), SUN, { x:-.07, y:1.8, rz:-.42 });
    else if (e === "school") c.add(cyl(.34, .34, .12, 20), "#FFFFFF", { y:1.98, rx:Math.PI / 2 }).add(box(.05, .24, .04), INK, { y:2.06, z:.09 }).add(box(.2, .05, .04), INK, { x:.08, y:1.98, z:.09 });
    else if (e === "pencil") c.add(cyl(.12, .12, .72, 6), SUN, { y:2.12, rz:-.5 }).add(cone(.12, .24, 6), "#F6D2B0", { x:-.23, y:1.7, rz:Math.PI - .5 }).add(cyl(.12, .12, .12, 6), CORAL, { x:.2, y:2.48, rz:-.5 });
    else for (let i = 0; i < 5; i++) { const a = i / 5 * Math.PI * 2 + Math.PI / 2; c.add(cone(.13, .4, 4), SUN, { x:Math.cos(a) * .2, y:2.02 + Math.sin(a) * .2, rz:a - Math.PI / 2, sz:.5 }); }
  },
  shell(c, l, g, r) { const col = [CORAL, SUN, "#FFF6EC", "#FFB3A6"][Math.floor(r() * 4)]; for (let i = -2; i <= 2; i++) c.add(new T_Capsule(.03, .15 - Math.abs(i) * .02, 3, 7), col, { x:Math.sin(i * .36) * .1, y:.045, z:-Math.cos(i * .36) * .1, rx:-Math.PI / 2 + .12, rz:-i * .36 }); c.add(ball(.05, 1), col, { y:.045, sy:.7 }); },
  post(c, l, g) { // g is 1 when there is a letter for you: then the little flag is up
    c.add(box(1.25, .95, 1), SUN, { y:.48 }).add(roof(1.65, .62, 1.3), CORAL, { y:1.16 }).add(box(.3, .56, .06), INK, { x:-.3, y:.28, z:.51 }).add(box(.62, .07, .34), CREAM, { x:.27, y:.72, z:.62, rx:.3 });
    l.add(box(.44, .34, .05), "#fff", { x:.27, y:.5, z:.51 }); c.add(box(.36, .24, .02), "#fff", { x:-.3, y:.78, z:.52 }).add(cyl(.035, .045, .62, 6), DARKWOOD, { x:1, y:.31, z:.34 }).add(box(.24, .22, .4), "#3E6FA3", { x:1, y:.7, z:.34 });
    c.add(cyl(.018, .018, .36, 5), CREAM, { x:1.14, y:g ? .92 : .7, z:.34, rx:g ? 0 : Math.PI / 2 }).add(box(.02, .13, .2), CORAL, { x:1.14, y:g ? 1.05 : .7, z:g ? .43 : .52 });
  },
  rock(c, l, g, r) { c.add(ball(.5 + r() * .3, 1), "#C8BFD2", { y:.05, sy:.6, ry:r() * 6 }); },
  sign(c, l, g, r, ctx) { c.add(cyl(.05, .06, 1.1, 6), WOOD, { y:.55 }).add(box(1, .42, .08), ctx.color || CORAL, { y:1.05 }).add(cone(.21, .3, 4), ctx.color || CORAL, { x:.6, y:1.05, rz:-Math.PI / 2, sz:.2 }); },
};

/* ------------------------------------------------------------ things that move on their own: each returns meshes' geometry in parts */
export const MOVERS = {
  boat(tone, sail = CREAM) {
    const hull = new Clay(), pts = [[0, 0], [.34, .02], [.5, .22], [.56, .42], [.5, .42], [0, .34]].map(p => new Vector2(...p));
    hull.add(new LatheGeometry(pts, 16), [CORAL, "#3E6FA3", SUN][tone % 3], { sz:1.9 }).add(cyl(.04, .05, 2, 6), DARKWOOD, { y:1.2, z:.1 }).add(box(.05, .05, 1.1), DARKWOOD, { y:.62, z:-.3 });
    return { still:hull, sail };
  },
  mill(g) {
    const k = .6 + g * .34, tower = new Clay(), blades = new Clay();
    tower.add(cyl(.34 * k, .56 * k, 1.8 * k, 12), CREAM, { y:.9 * k }).add(cone(.46 * k, .5 * k, 12), SKY, { y:2.05 * k }).add(box(.24, .44, .08), INK, { y:.24, z:.52 * k });
    for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2; blades.add(box(.07, 1.12 * k, .05), DARKWOOD, { x:Math.sin(a) * .56 * k, y:Math.cos(a) * .56 * k, rz:-a }); blades.add(box(.3, .8 * k, .03), i % 2 ? CORAL : SUN, { x:Math.sin(a) * .7 * k + Math.cos(a) * .15, y:Math.cos(a) * .7 * k - Math.sin(a) * .15, rz:-a }); }
    blades.add(ball(.1, 1), INK);
    return { still:tower, blades, hub:[0, 1.82 * k, .52 * k] };
  },
  sheep(g) {
    const k = .55 + g * .4, body = new Clay();
    [[0, .5, 0, .34], [.22, .52, .05, .27], [-.22, .52, 0, .28], [0, .66, .02, .27], [.1, .52, -.16, .25], [-.1, .52, .16, .25]].forEach(([x, y, z, r]) => body.add(ball(r * k * 1.05, 1), "#FFFDF8", { x:x * k, y:y * k, z:z * k }));
    [[.18, .12], [-.18, .12], [.18, -.12], [-.18, -.12]].forEach(([x, z]) => body.add(cyl(.045 * k, .04 * k, .32 * k, 5), INK, { x:x * k, y:.16 * k, z:z * k }));
    body.add(ball(.17 * k, 1), INK, { x:.5 * k, y:.6 * k, sx:1.15, sy:.95 }).add(ball(.13 * k, 1), "#FFFDF8", { x:.42 * k, y:.75 * k });
    return { still:body };
  },
  paperboat() {
    const b = new Clay();
    b.add(new CylinderGeometry(.62, .3, .34, 4, 1), "#FFFFFF", { y:.12, sz:.5, ry:Math.PI / 4 }).add(cone(.36, .62, 4), "#F3EAF1", { y:.5, sz:.4 });
    return { still:b };
  },
};
/* a kite or a sail: two triangles that can carry a drawing */
export function cloth(points) {
  const g = new BufferGeometry(), p = [], uv = []; const xs = points.map(q => q[0]), ys = points.map(q => q[1]);
  const x0 = Math.min(...xs), x1 = Math.max(...xs), y0 = Math.min(...ys), y1 = Math.max(...ys);
  for (let i = 1; i < points.length - 1; i++) for (const q of [points[0], points[i], points[i + 1]]) { p.push(q[0], q[1], q[2] || 0); uv.push((q[0] - x0) / (x1 - x0), (q[1] - y0) / (y1 - y0)); }
  g.setAttribute("position", new Float32BufferAttribute(p, 3)); g.setAttribute("uv", new Float32BufferAttribute(uv, 2)); g.computeVertexNormals();
  return g;
}
export { ball, box, cone, cyl, SphereGeometry, TorusGeometry };
