/* The small person in 3D. Real proportions and soft shapes: arms, legs and body are single smooth surfaces that bend at the joints,
   the head has a jaw, a nose, ears and hair that follows the skull. Poses are the flat angles from moves.js; here they get depth. */
import { BoxGeometry, BufferAttribute, BufferGeometry, CapsuleGeometry, Color, Group, LatheGeometry, Mesh, MeshLambertMaterial, SphereGeometry, TorusGeometry, Matrix4, Vector2, Vector3 } from "../../vendor/three.js";
import { Clay } from "./place-things.js";
import { clean, colours, mixHex } from "./looks.js";
const rad = Math.PI / 180, SCALE = .0082, clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), smooth = (a, b, v) => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t); };
const V = (x = 0, y = 0, z = 0) => new Vector3(x, y, z), Z = V(0, 0, 1);

/* a surface around a line: rings of [place along the line, half width, half depth, colour]; two rings at one place make a seam */
class Skin {
  constructor(rings, mat, seg = 16) {
    this.rings = rings; this.seg = seg; const n = rings.length * (seg + 1), g = this.geo = new BufferGeometry(), idx = [], col = new Float32Array(n * 3), c = new Color(); this.p = new Float32Array(n * 3); this.n = new Float32Array(n * 3);
    rings.forEach((r, i) => { c.set(r[3]); for (let j = 0; j <= seg; j++) { const k = (i * (seg + 1) + j) * 3; col[k] = c.r; col[k + 1] = c.g; col[k + 2] = c.b; if (i < rings.length - 1 && j < seg) { const a = i * (seg + 1) + j, b = a + seg + 1; idx.push(a, a + 1, b, a + 1, b + 1, b); } } });
    g.setAttribute("position", new BufferAttribute(this.p, 3)); g.setAttribute("normal", new BufferAttribute(this.n, 3)); g.setAttribute("color", new BufferAttribute(col, 3)); g.setIndex(idx);
    this.mesh = new Mesh(g, mat); this.mesh.castShadow = this.mesh.receiveShadow = true; this.mesh.frustumCulled = false;
  }
  /* line(v) gives the point, wide the direction of the width at a point */
  bend(line, wide) {
    const { rings, seg, p, n } = this, t = V(), w = V(), d = V(), o = V(), e = .012; let k = 0;
    for (const [v, rw, rd] of rings) { o.copy(line(v)); t.copy(line(v + e)).sub(line(v - e)).normalize(); w.copy(wide).addScaledVector(t, -wide.dot(t)).normalize(); d.crossVectors(t, w);
      for (let j = 0; j <= seg; j++) { const a = j / seg * Math.PI * 2, c = Math.cos(a), s = Math.sin(a); for (let i = 0; i < 3; i++) { const wi = w.getComponent(i), di = d.getComponent(i); p[k + i] = o.getComponent(i) + wi * c * rw + di * s * rd; n[k + i] = wi * c / Math.max(rw, .1) + di * s / Math.max(rd, .1); } const l = Math.hypot(n[k], n[k + 1], n[k + 2]) || 1; n[k] /= l; n[k + 1] /= l; n[k + 2] /= l; k += 3; } }
    this.geo.attributes.position.needsUpdate = this.geo.attributes.normal.needsUpdate = true;
  }
}
/* two bones with a soft joint; v runs 0 to 1 over both and may go a little past the ends */
const limbLine = (a, k, b) => { const l1 = a.distanceTo(k), l2 = k.distanceTo(b), L = l1 + l2, soft = 9, u = V().subVectors(k, a).normalize(), w = V().subVectors(b, k).normalize(), out = V(), p = V(), q = V(); return (v) => { const s = v * L, x = s - l1; if (Math.abs(x) >= soft) return x < 0 ? out.copy(a).addScaledVector(u, s) : out.copy(k).addScaledVector(w, x); const t = (x + soft) / (2 * soft); p.copy(k).addScaledVector(u, -soft); q.copy(k).addScaledVector(w, soft); return out.set(0, 0, 0).addScaledVector(p, (1 - t) ** 2).addScaledVector(k, 2 * t * (1 - t)).addScaledVector(q, t * t); }; };

/* the head as a direction turned into a point: a skull that narrows to a jaw */
function skull(d, out = V()) { const low = Math.max(0, -d.y), up = Math.max(0, d.y); return out.set(d.x * 13.3 * (1 + .26 * low * (1 - low) - .12 * low ** 3) * (1 - .05 * up ** 3), d.y * 16.6, d.z * (d.z > 0 ? 15.2 * (1 - .06 * low) : 16.4 * (1 - .34 * low ** 1.4))); }
function shell(thick, color, mat, junk, fine = 1) { // a layer over the skull; where thick is below zero it hides inside
  const g = new SphereGeometry(1, 48 * fine, 36 * fine), p = g.attributes.position, col = new Float32Array(p.count * 3), c = new Color(color), d = V(), o = V(); for (let i = 0; i < p.count; i++) { d.fromBufferAttribute(p, i).normalize(); skull(d, o); const t = thick(d); o.addScaledVector(d, t); p.setXYZ(i, o.x, o.y, o.z); col.set([c.r, c.g, c.b], i * 3); } g.setAttribute("color", new BufferAttribute(col, 3)); g.computeVertexNormals(); junk.push(g); const m = new Mesh(g, mat); m.castShadow = true; return m;
}
/* where hair begins: high on the forehead, in front of the ears, low at the neck */
const line0 = (d) => { const f = d.z / Math.hypot(d.x, d.z || .001); return (f > 0 ? .02 + .47 * smooth(0, .7, f) + .07 * smooth(.3, .55, Math.abs(d.x)) * smooth(.3, .7, f) : .02 - .6 * smooth(0, .7, -f)) + .007 * Math.sin(d.x * 24) + .008 * Math.sin(d.x * 9 + 1); }, inHair = (d, soft = .1) => smooth(line0(d) - .02, line0(d) + soft, d.y);
function hairOf(L, C, mat, junk) {
  const g = new Group(), add = (thick, color = C.hair) => g.add(shell(thick, color, mat, junk, 2)), lay = (t, soft) => (d) => -1.8 + inHair(d, soft) * (1.8 + t(d)), more = new Clay(), ball = (x, y, z, r, o = {}) => more.add(new SphereGeometry(r, 12, 10), o.c || C.hair, { x, y, z, ...o }), d = V(), o = V();
  const dots = (n, f) => { for (let i = 0; i < n; i++) { const y = 1 - (i + .5) / n * 1.7, q = Math.sqrt(Math.max(0, 1 - y * y)), a = i * 2.39996; d.set(Math.cos(a) * q, y, Math.sin(a) * q); if (inHair(d, .06) > .5) { skull(d, o); f(o, d, i); } } };
  switch (L.hair) {
    case "short": add(lay(d => 1.5 + 2.1 * Math.max(0, d.y) + 1.3 * smooth(.2, .7, d.z) * smooth(.45, .7, d.y))); break;
    case "buzz": add(lay(() => .45, .05), mixHex(C.hair, C.skin, .18)); break;
    case "waves": add(lay(d => 1.8 + 2.6 * Math.max(0, d.y) + 2.4 * smooth(-.5, .6, d.x) * smooth(.3, .8, d.y) + .5 * Math.sin(d.x * 16 + d.z * 7))); break;
    case "curls": add(lay(() => 1.2)); dots(150, (p, d, i) => ball(p.x + d.x * 1.7, p.y + d.y * 2, p.z + d.z * 1.7, 2.7 + (i * 7 % 5) * .16)); break;
    case "afro": add(lay(d => 8.4 + 1.6 * Math.max(0, d.y) - 2.6 * smooth(.3, .9, d.z), .34)); dots(210, (p, d, i) => { const k = 7.2 + 1.6 * Math.max(0, d.y) - 2.8 * smooth(.3, .9, d.z); ball(p.x + d.x * k, p.y + d.y * k, p.z + d.z * k, 2.5 + (i * 7 % 4) * .15); }); break;
    case "bob": { add(lay(d => 2.6 + 1.2 * Math.max(0, d.y))); const pts = [[12.6, 5], [13, -6], [12.2, -15.500], [13.8, -17.500], [16, -14], [16.4, -7], [15.6, 0], [13.6, 6]].map(q => new Vector2(...q)); for (const q of [pts, [...pts].reverse()]) more.add(new LatheGeometry(q, 30, Math.PI * .36, Math.PI * 1.28), C.hair, { z:-1.6, sz:1.06 }); break; }
    case "tail": { add(lay(d => 1.4 + .7 * Math.max(0, d.y))); ball(0, 6, -18, 3, { c:C.top, sz:.6 }); [[8, -21, 4.4], [4, -24.500, 5], [-2, -26, 4.900], [-8, -26, 4.200], [-14, -25, 3.200], [-18.500, -24, 1.900]].forEach(([y, z, r]) => ball(0, y - 1, z, r)); break; }
    case "bun": add(lay(d => 1.4 + .7 * Math.max(0, d.y))); ball(0, 17, -8, 6.600, { sy:.86 }); ball(0, 13, -7.500, 4.600, { c:C.top, sy:.3 }); break;
    case "scarf": { const face = (d) => Math.hypot(d.x / .74, (d.y + .06) / .8); g.add(shell((d) => d.z > 0 ? -2.2 + smooth(.74, 1.02, face(d)) * 4.500 : 2.3 + .4 * Math.max(0, d.y), C.scarf, mat, junk, 2)); break; }
  }
  if (!more.empty) { const q = more.build(); junk.push(q); const m = new Mesh(q, mat); m.castShadow = true; g.add(m); } return g;
}

export function makeFigure({ mat = true, look = null } = {}) {
  const L = clean(look), C = colours(L), root = new Group(), body = new Group(), junk = [], M = new MeshLambertMaterial({ vertexColors:true }), W = [.9, 1, 1.15][L.build], S = (r) => r.map(([v, a, b, c]) => [v, a * W, (b ?? a) * W, c]); junk.push(M); root.scale.setScalar(SCALE); root.add(body);
  const skin = C.skin, top = C.top, hem = C.hem, sleeve = L.top === "long" ? .93 : L.top === "tee" ? .4 : 0, put = (rings, seg) => { const s = new Skin(rings, M, seg); junk.push(s.geo); body.add(s.mesh); return s; };
  /* arms: shoulder, upper arm, elbow, forearm, wrist, with the sleeve where the top ends */
  const bare = [[-.118, .2, .2], [-.112, 2.300, 2.200], [-.095, 4.300, 4.100], [-.07, 5.500, 5.400], [-.035, 6.500, 6.300], [.02, 7, 6.800], [.14, 6.8, 6.7], [.32, 6.4, 6.5], [.46, 5.4, 5.6], [.54, 5.1, 5.3], [.64, 5.500, 5.400], [.76, 5, 4.700], [.9, 3.9, 3.5], [1, 3.4, 3], [1.04, 3.2, 2.7]], rim = (v) => bare.reduce((a, b) => Math.abs(b[0] - v) < Math.abs(a[0] - v) ? b : a), armRings = [];
  if (sleeve) { bare.filter(r => r[0] < sleeve).forEach(r => armRings.push([r[0], r[1] + smooth(-.12, .3, r[0]) * 1.300 + .1, r[2] + smooth(-.12, .3, r[0]) * 1.300 + .1, top])); const e = rim(sleeve); armRings.push([sleeve - .025, e[1] + 1.900, e[2] + 1.900, top], [sleeve - .025, e[1] + 2, e[2] + 2, hem], [sleeve, e[1] + 1.900, e[2] + 1.900, hem], [sleeve, e[1] - .2, e[2] - .2, skin]); bare.filter(r => r[0] > sleeve).forEach(r => armRings.push([...r, skin])); } else bare.forEach(r => armRings.push([...r, skin]));
  const arms = [0, 1].map(() => put(S(armRings), 14));
  const long = L.legs === "long", legRings = long ? [[-.09, 7, 8, C.legs], [-.03, 10.600, 11.400, C.legs], [.05, 11.400, 12, C.legs], [.2, 10.600, 11, C.legs], [.38, 9, 9.300, C.legs], [.5, 8.200, 8.600, C.legs], [.62, 8, 8.500, C.legs], [.78, 7.300, 7.600, C.legs], [.9, 6.900, 7.100, C.legs], [.94, 6.900, 7.100, C.legs], [.94, 4.300, 4.600, skin], [1.02, 4.100, 4.500, skin]]
    : [[-.09, 7, 8, C.legs], [-.03, 10.800, 11.600, C.legs], [.05, 11.900, 12.400, C.legs], [.2, 11.900, 12.200, C.legs], [.37, 11.500, 11.700, C.legs], [.37, 8.600, 8.800, skin], [.46, 7.400, 7.600, skin], [.52, 6.800, 7.100, skin], [.6, 6.800, 7.500, skin], [.7, 6.700, 7.400, skin], [.82, 5.300, 5.700, skin], [.93, 4.200, 4.500, skin], [.95, 4.600, 4.900, C.sole], [1.02, 4.500, 4.900, C.sole]];
  const legs = [0, 1].map(() => put(S(legRings), 16));
  /* body: trousers up to the waist, the top over them, rounded shoulders */
  const trunk = put([...S([[-.17, 3, 3, C.legs], [-.14, 10.500, 8.500, C.legs], [-.06, 15.200, 11.600, C.legs], [.04, 15.700, 11.900, C.legs], [.12, 14.800, 11.100, C.legs]]), ...S([[.05, 16.800, 12.900, hem], [.08, 16.700, 12.800, hem], [.08, 16.600, 12.700, top], [.22, 14.700, 11.500, top], [.38, 14.800, 11.300, top], [.56, 16.900, 12.300, top], [.7, 18.800, 12.500, top], [.8, 20.300, 11.700, top], [.87, 20.400, 10.600, top], [.92, 18.300, 9.600, top], [.965, 13.800, 8.600, top], [1.01, 9.400, 7.600, top], [1.035, 7.600, 7, top], [1.035, 6.800, 6.400, L.hair === "scarf" ? C.scarf : skin], [1.08, 5.800, 5.900, L.hair === "scarf" ? C.scarf : skin]])], 24);
  const cape = L.hair === "scarf" ? new Group() : null; if (cape) { const c = new Clay(); c.add(new LatheGeometry([[16, .5], [21, -4], [21.500, -3], [19, 1.500], [15.500, 5], [13.200, 8.500], [11, 12]].map(q => new Vector2(...q)), 28), C.scarf, { sz:.68 }); const g = c.build(), m = new Mesh(g, M); junk.push(g); m.castShadow = m.receiveShadow = true; m.scale.set(W, 1, W); cape.add(m); body.add(cape); }
  const neck = put(S([[-.2, 6.200, 6.200, skin], [.2, 5.600, 5.900, skin], [.7, 5.400, 5.700, skin], [1, 5.300, 5.500, skin]]), 14);
  const still = (clay) => { const g = clay.build(); junk.push(g); const m = new Mesh(g, M); m.castShadow = m.receiveShadow = true; return m; };
  /* hands: a palm, four fingers, a thumb; x points along the fingers, y away from the palm */
  const hands = [1, -1].map(s => { const c = new Clay(); c.add(new SphereGeometry(1, 12, 10), skin, { x:4.200, sx:5.400, sy:2.700, sz:4.200 }); [-2.550, -.85, .85, 2.550].forEach((z, i) => c.add(new CapsuleGeometry(1.200, [3.200, 4.200, 4, 2.800][i], 4, 8), skin, { x:9 + [0, .6, .5, -.3][i], y:-.35, z, rz:-Math.PI / 2 - .12 })); c.add(new CapsuleGeometry(1.350, 3.200, 4, 8), skin, { x:5, y:-.3, z:s * 4.700, rz:-Math.PI / 2, ry:-s * .75 }); const m = still(c); m.scale.setScalar(.95 + (W - 1) * .4); body.add(m); return m; });
  /* shoes: a sole, a toe cap, a heel; x points to the toes */
  const shoes = [0, 1].map(() => { const c = new Clay(), sh = C.shoe; c.add(new SphereGeometry(1, 16, 12), sh, { x:9.800, y:-4.600, sx:8.200, sy:4.300, sz:5 }).add(new SphereGeometry(1, 16, 12), sh, { x:1, y:-3.400, sx:7.400, sy:5.600, sz:5 }).add(new SphereGeometry(1, 14, 10), sh, { x:-1, y:-.6, sx:5.200, sy:4.600, sz:4.700 }); c.add(new CapsuleGeometry(4.900, 13.500, 5, 14), C.sole, { x:5.500, y:-7.300, rz:Math.PI / 2, sx:.3 }); [3.500, 5.900, 8.300].forEach(x => c.add(new CapsuleGeometry(.5, 4, 2, 6), top, { x, y:-.2 - (x - 3) * .42, rx:Math.PI / 2 })); const m = still(c); body.add(m); return m; });

  /* head */
  const head = new Group(); body.add(head); head.add(shell(() => 0, skin, M, junk)); const face = new Clay(), on = (x, y, lift = 0) => { const d = V(x / 13.4, y / 16.6, 1); d.z = Math.sqrt(Math.max(.05, 1 - d.x * d.x - d.y * d.y)); const p = skull(d); return p.z + lift; };
  for (const s of [-1, 1]) {
    face.add(new SphereGeometry(1, 14, 10), "#FFFFFF", { x:s * 5.100, y:1.500, z:on(5.100, 1.500, -.55), sx:2.650, sy:2, sz:1.300, ry:s * .32 }).add(new SphereGeometry(1, 14, 8, 0, Math.PI * 2, 0, Math.PI * .5), skin, { x:s * 5.100, y:2.350, z:on(5.100, 1.500, -.62), sx:3.050, sy:1.550, sz:1.750, ry:s * .32, rx:.2 }).add(new SphereGeometry(1.420, 12, 10), "#33231D", { x:s * 4.950, y:1.450, z:on(5, 1.500, .2), sz:.55, ry:s * .3 }).add(new SphereGeometry(.42, 8, 6), "#FFFFFF", { x:s * 4.950 + .5, y:1.950, z:on(5, 1.500, .97) });
    face.add(new TorusGeometry(2.720, .36, 6, 14, Math.PI * .86), mixHex(C.hair, "#1C1B22", .5), { x:s * 5.100, y:1.150, z:on(5.100, 1.500, .6), rz:.22, sy:.82, ry:s * .32 }).add(new CapsuleGeometry(.68, 3.900, 3, 8), mixHex(C.hair, "#1C1B22", l0(L)), { x:s * 5.300, y:6.200, z:on(5.300, 6.200, .2), rz:Math.PI / 2 - s * .03, ry:s * .3, sx:1.05 });
    face.add(new SphereGeometry(1, 12, 10), skin, { x:s * 13.300, y:-.5, z:-1, sx:1.700, sy:3.900, sz:2.600, rz:-s * .12 }).add(new SphereGeometry(1, 10, 8), C.shade, { x:s * 14.500, y:-.4, z:-.4, sx:.6, sy:2.200, sz:1.300 });
  }
  face.add(new CapsuleGeometry(1.150, 4.200, 4, 10), skin, { y:-.6, z:on(0, -.6, .15), rx:-.2 }).add(new SphereGeometry(1, 12, 10), skin, { y:-3.400, z:on(0, -3.400, .75), sx:2.250, sy:1.550, sz:1.900 }); for (const s of [-1, 1]) face.add(new SphereGeometry(1, 8, 8), skin, { x:s * 1.600, y:-3.700, z:on(1.600, -3.700, .35), sx:1.050, sy:.95, sz:1.100 });
  face.add(new TorusGeometry(4.300, .58, 6, 16, Math.PI * .56), C.lip, { y:-4.600, z:on(0, -8.300, .1), rz:Math.PI * 1.22, rx:.12 }).add(new SphereGeometry(1, 10, 8), C.lip, { y:-9.300, z:on(0, -9.300, -.1), sx:2, sy:.7, sz:.7 });
  if (L.glasses) { for (const s of [-1, 1]) face.add(new TorusGeometry(3.900, .42, 6, 24), "#1F2A44", { x:s * 5.200, y:1.300, z:on(5.200, 1.300, 2), ry:s * .22 }).add(new CapsuleGeometry(.4, 11, 2, 6), "#1F2A44", { x:s * 11.700, y:1.800, z:6.600, rx:Math.PI / 2, rz:-s * .3 }); face.add(new CapsuleGeometry(.42, 2, 2, 6), "#1F2A44", { y:1.900, z:on(0, 1.900, 2.500), rz:Math.PI / 2 }); }
  head.add(still(face));
  if (L.beard) { const thickB = L.beard === 1 ? 1.75 : 3.2; head.add(shell((d) => { // cheeks down to the chin, a moustache, and room for the mouth
    if (d.z < -.25) return -1.500; const ax = Math.abs(d.x), upper = -.2 - .2 * smooth(.62, .3, ax) + .24 * smooth(.62, .85, ax), jaw = smooth(upper + .05, upper - .1, d.y) * smooth(-.25, .1, d.z), tash = smooth(.36, .25, ax) * smooth(.085, .035, Math.abs(d.y + .325)), mouth = smooth(.8, 1.25, Math.hypot(d.x / .27, (d.y + .5) / .115)); return -1.500 + Math.max(jaw * mouth, tash) * thickB; }, L.beard === 1 ? mixHex(C.hair, skin, .45) : C.hair, M, junk, 2)); }
  head.add(hairOf(L, C, M, junk)); head.scale.setScalar(1.04);
  if (mat) { const c = new Clay(); c.add(new BoxGeometry(250, 3, 92), "#FFE1DB", { y:1.500 }).add(new BoxGeometry(236, 3.400, 6), "#FF9C8B", { y:1.500, z:36 }); const m = still(c); m.castShadow = false; root.add(m); }

  const basis = new Matrix4(), A = V(), B = V(), N = V(), aim = (m, at, x, up) => { A.copy(x).normalize(); N.crossVectors(A, up).normalize(); B.crossVectors(N, A); basis.makeBasis(A, B, N); m.quaternion.setFromRotationMatrix(basis); m.position.copy(at); };
  /* P is a pose in flat angles, 0 is down for limbs and up for the body; y grows upwards here */
  function pose(P, side = 1) {
    const f = P.front, dir = (a, l) => [Math.sin(a * rad) * l, -Math.cos(a * rad) * l], T = V(Math.sin(P.t * rad) * 64, Math.cos(P.t * rad) * 64), nx = T.y / 64, ny = -T.x / 64, mid = V(T.x / 2 - nx * P.bend * 2, T.y / 2 - ny * P.bend * 2), wide = f ? V(nx, ny, 0) : Z;
    const chain = (o, a, b, l1, l2, z2) => { const p = dir(a, l1), q = dir(b, l2), k = V(o.x + p[0], o.y + p[1], o.z + z2); return [o, k, V(k.x + q[0], k.y + q[1], k.z + z2 * .4)]; }, sw = 16.200 * W, hw = 8.200 * W;
    const arm = [0, 1].map(j => { const s = j ? -1 : 1, o = f ? V(T.x * .855 + nx * s * sw, T.y * .855 + ny * s * sw, 0) : V(T.x * .855, T.y * .855, s * sw); return chain(o, P.ua[j], P.la[j], 33, 31, f ? 3 : s * .8); }), leg = [0, 1].map(j => { const s = j ? -1 : 1; return chain(f ? V(s * hw, -2, 0) : V(0, -1, s * hw), P.ul[j], P.ll[j], 44, 43, 0); });
    const FOOT = { flat:[12, -1.500], toes:[4, -11], back:[-12, -1], up:[2, 12] }, toe = leg.map((l, j) => { const e = l[2], v = FOOT[P.f?.[j]] || FOOT.flat; return f ? V(e.x + (e.x >= 0 ? 4 : -4), e.y - 1.500, e.z + 12) : V(e.x + v[0], e.y + v[1], e.z); });
    const hd = V(T.x + Math.sin(P.h * rad) * 26.500, T.y + Math.cos(P.h * rad) * 26.500, 0), floor = Math.min(...arm.map(a => a[2].y - 6.500), ...leg.map((l, j) => Math.min(l[2].y - 8.800, l[1].y - 9, toe[j].y - 8)), -13, T.y - 16, hd.y - 18), xs = [0, T.x, hd.x, ...arm.flat().map(v => v.x), ...leg.flat().map(v => v.x)], cx = (Math.min(...xs) + Math.max(...xs)) / 2;
    const curve = V(), spine = (v) => curve.set(2 * v * (1 - v) * mid.x + v * v * T.x, 2 * v * (1 - v) * mid.y + v * v * T.y, 0); trunk.bend(spine, wide);
    const n0 = V(T.x * .98, T.y * .98), n1 = V(hd.x - Math.sin(P.h * rad) * 7, hd.y - Math.cos(P.h * rad) * 7), nl = V(); neck.bend((v) => nl.copy(n0).lerp(n1, v), wide);
    [0, 1].forEach(j => {
      arms[j].bend(limbLine(...arm[j]), Z); legs[j].bend(limbLine(...leg[j]), Z);
      // a hand near the ground lies flat on it, otherwise it follows the forearm
      const w = arm[j][2], fore = V().subVectors(w, arm[j][1]), down = !f && w.y - floor < 11; aim(hands[j], w.clone().add(down ? V(-2, -3.200, 0) : V()), down ? V(1, 0, 0) : fore, down ? V(0, 1, 0) : f ? V(j ? .7 : -.7, .1, .75) : V(0, 0, j ? 1 : -1));
      const e = leg[j][2], to = V().subVectors(toe[j], e); aim(shoes[j], e, to, f ? V(0, 1, 0) : V(-to.y, to.x, 0).multiplyScalar(P.f?.[j] === "back" ? -1 : 1));
    });
    head.position.copy(hd); head.rotation.set(0, 0, 0); if (f) head.rotation.z = -P.h * 1.05 * rad; else { head.rotation.order = "ZYX"; head.rotation.y = Math.PI / 2; head.rotation.z = -P.h * rad; }
    if (cape) { const a = P.t + (P.h - P.t) * .3; cape.position.set(T.x, T.y, 0); cape.rotation.set(0, f ? 0 : Math.PI / 2, -a * rad, "ZYX"); }
    body.position.set(-cx * side + (P.x || 0) * side, -floor + (P.y || 0) + (mat ? 3 : 0), 0); body.scale.x = side; root.userData.turn = f ? .1 : -.34 * side;
  }
  return { root, pose, dispose:() => junk.forEach(q => q.dispose()) };
}
const l0 = (l) => l.hairColor > 5 ? .1 : .35;
