/* Your place: one small island in 3D, in the light and weather of your own city.
   It is built from the list of good things you did. Time makes them grow. */
import * as T from "../../vendor/three.js";
import { lerp, clamp, smooth, outBack, inOut, out, lightAt, sunDir, skyDome, clayMaterial } from "./place-light.js";
import { BUILD, MOVERS, Clay, INK, CORAL, SUN, SKY, CREAM, DARKWOOD, ball, box, cone, cyl, cloth, hash, rng, seasonOf } from "./place-things.js";

/* the land */
const reach = (n) => 8.3 + Math.min(7, Math.sqrt(n) * .5);
const wob = (th) => 1 + .07 * Math.sin(2 * th + .6) + .05 * Math.sin(3 * th + 2) + .03 * Math.sin(5 * th);
const HILLS = [[-4.2, -3.8, 2.6, 3.4], [3.6, -4.6, 1.5, 3], [6.2, -1.6, .5, 2]];
const FIGURE = 1.2, SHORE = 1.8;
const bend = (a, b) => Math.abs(((a - b + Math.PI * 3) % (Math.PI * 2)) - Math.PI);
/* bay: for breathing, the south beach runs out long and shallow, so the water has room to come and go */
function ground(x, z, R, bay = false) {
  const th = Math.atan2(z, x), t = Math.hypot(x, z) / (R * wob(th)); let edge = 1 - smooth(.78, 1.08, t);
  if (bay) edge = lerp(edge, 1 - smooth(.42, 1.1, t), 1 - smooth(.8, 1.15, bend(th, SHORE)));
  let h = -1 + edge * 1.5;
  for (const [hx, hz, a, w] of HILLS) h += a * Math.exp(-((x - hx) ** 2 + (z - hz) ** 2) / (w * w)) * edge;
  return h;
}
const PATH = [[-1.6, 2.6], [-1.9, 4.4], [-2.6, 6.6]], PATH2 = [[-1.4, 2.7], [1.2, 2.5], [3.8, 1.2], [6.1, -.9]];
const segDist = (x, z, a, b) => { const dx = b[0] - a[0], dz = b[1] - a[1], t = clamp(((x - a[0]) * dx + (z - a[1]) * dz) / (dx * dx + dz * dz)); return Math.hypot(x - a[0] - dx * t, z - a[1] - dz * t); };
const pathDist = (x, z) => Math.min(...[PATH, PATH2].flatMap(p => p.slice(1).map((b, i) => segDist(x, z, p[i], b))));

/* where a new thing goes: the same history always gives the same island, and nothing you have ever moves */
export const KIND = { outside:"tree", social:"house", create:"kite", calm:"boat", rest:"sheep", practical:"garden", learn:"lamp", focus:"cairn", culture:"pavilion", move:"mill" };
const LIKES = { tree:[[-6, -2.6], [-2, -5.6], [3.2, -5.4], [6.4, -3.4], [-7, .8]], house:[[-4.6, 2.2], [.9, .4], [3.7, 3.2], [-.4, -1.6]], garden:[[.4, 3.7], [2.2, 4.8], [-4, 4]], lamp:[[-1.6, 4], [1.3, 2.7], [3.6, 1.5], [5.2, .2]],
  cairn:[[6, 2.8], [4.8, 4.6], [7, 1]], pavilion:[[3.8, -1.2], [-2.6, -.8]], mill:[[-3.8, -3.4], [3.4, -3.6], [-5.6, -1]], sheep:[[2.6, .2], [4.8, -1.8], [-3, -.6], [.6, 5.4]], kite:[[-1, -3], [5, 0], [-5.6, 1.6]] };
const ROOM = { tree:.95, house:1.95, garden:1.35, lamp:.75, cairn:.8, pavilion:1.6, mill:2.2, sheep:.75, kite:1.9 };
function layout(things) {
  const spots = Array.from({ length:640 }, (_, i) => { const r = Math.sqrt((i + .5) / 640) * 15, a = i * 2.39996; return [Math.cos(a) * r, Math.sin(a) * r]; });
  const taken = [[-1.6, 1.3, 1.6], [6.7, -1.7, 1.2], [-3.6, .1, .8], [-6.1, -3.2, .9], [-5.2, -5, .8], [-1.4, -5.8, .8], [4.6, -5.4, .9], [2.6, -5.9, .7]], out = new Map(); let boats = 0;
  things.forEach((it, i) => {
    const kind = it.kind || KIND[it.cat] || "tree", h = hash(it.id), R = reach(i);
    if (kind === "boat" || kind === "paperboat") {
      const a = 1.05 + boats * 2.39996 * .62, r = R * 1.28 + (boats % 4) * 1.5 + (h % 10) * .06; boats++;
      const x = Math.cos(a) * r, z = Math.sin(a) * r * .92; out.set(it.id, { x, z, kind, ry:it.art ? Math.atan2(x, z) + Math.PI / 2 : (h % 628) / 100 }); return; // a drawn sail faces outwards, so you see it when you go there
    }
    let best = null, top = -1e9;
    for (const tight of [1, .72, .45]) {
      for (const [x, z] of spots) {
        const t = Math.hypot(x, z) / (R * wob(Math.atan2(z, x))); if (t > .84) continue;
        const need = (ROOM[kind] || 1) * tight; if (taken.some(q => Math.hypot(q[0] - x, q[1] - z) < q[2] * tight + need * .6)) continue;
        const pd = pathDist(x, z); if (kind !== "lamp" && kind !== "kite" && pd < need * .7 + .2) continue;
        if (kind === "lamp" && pd < .45) continue;
        const like = Math.max(...(LIKES[kind] || LIKES.tree).map(([a, b], j) => -Math.hypot(a - x, b - z) - ((h >>> (j * 3)) % 8) * .28));
        if (like > top) { top = like; best = [x, z]; }
      }
      if (best) break;
    }
    best ||= spots[h % 200]; taken.push([...best, ROOM[kind] || 1]);
    out.set(it.id, { x:best[0], z:best[1], kind, ry:kind === "house" || kind === "pavilion" || kind === "garden" ? ((h % 100) / 100 - .5) * .7 : (h % 628) / 100 });
  });
  return out;
}
export const grown = (days) => 1 - Math.exp(-Math.max(0, days) / 34);

/* two spots on the beach that no thing ever covers: one to move on, one to watch the tide from */
const beach = (a, t, R) => { const q = R * wob(a) * t; return [Math.cos(a) * q, Math.sin(a) * q]; };
const tideLine = (y) => { const want = 1 - (y + 1) / 1.5; let a = .42, b = 1.1; for (let i = 0; i < 18; i++) { const m = (a + b) / 2; smooth(.42, 1.1, m) < want ? a = m : b = m; } return a; };
const VIEWS = { // how the camera frames the place: island centre on screen (0 top, 1 bottom), closeness, tilt
  now:{ y:.36, near:1, tilt:15 }, full:{ y:.55, near:.94, tilt:13 }, explore:{ y:.5, near:1.02, tilt:20 }, peek:{ y:.115, near:.6, tilt:14 }, plant:{ y:.62, near:2.3, tilt:15 }, low:{ y:.52, near:1, tilt:10 }, high:{ y:.27, near:.94, tilt:13 }, light:{ y:.6, near:1.5, tilt:7 }, far:{ y:.37, near:.68, tilt:29 },
};

export default {
  id:"world", title:"Your place", about:"One island made of the good things you did, in your city's real light and weather. Drag to look around, tap a thing to remember it.",
  states:(() => {
    const cats = ["outside","social","calm","create","move","learn","practical","rest","focus","culture"], mk = (n, age) => Array.from({ length:n }, (_, i) => ({ id:"lab" + i, cat:cats[(i * 7 + (i >> 2)) % 10], t:"A good thing", days:age - i * age / n }));
    return { "First day":{ things:mk(1, 0), sky:{ s:.2, month:5 }, view:"explore" }, "A season in, noon":{ things:mk(26, 70), sky:{ s:.5, month:6 }, view:"explore" }, "Golden hour":{ things:mk(40, 120), sky:{ s:.94, month:9 }, view:"explore" },
      "Night":{ things:mk(40, 120), sky:{ s:1.45, month:7 }, view:"explore" }, "Rain":{ things:mk(26, 70), sky:{ s:.6, month:3, wet:true, cloud:1 }, view:"explore" }, "Snow":{ things:mk(26, 70), sky:{ s:.3, month:0, snow:true, cloud:.8 }, view:"explore" }, "A year of good things":{ things:mk(160, 365), sky:{ s:.75, month:4 }, view:"explore" } };
  })(),
  create(env, opts) {
    const bay = opts.scene === "shore", soil = (x, z, q) => ground(x, z, q, bay);
    const st = { things:opts.things || [], sky:{ s:.4, month:5, ...opts.sky }, view:opts.view || "now", yaw:0, spin:0, clock:null, mail:!!opts.mail, isles:opts.isles || [], focus:null, beam:null, dim:0, close:0, closer:0 };
    const canvas = env.el("canvas", "place-canvas"); canvas.setAttribute("aria-hidden", "true"); env.host.append(canvas);
    const gl = new T.WebGLRenderer({ canvas, antialias:true, alpha:false, powerPreference:"low-power" });
    gl.outputColorSpace = T.SRGBColorSpace; gl.shadowMap.enabled = true; gl.shadowMap.type = T.PCFSoftShadowMap; gl.shadowMap.autoUpdate = false;
    const scene = new T.Scene(), cam = new T.PerspectiveCamera(36, 1, 1, 400), root = new T.Group(); scene.add(root);
    const hemi = new T.HemisphereLight("#fff", "#fff", 1), sun = new T.DirectionalLight("#fff", 3), fill = new T.DirectionalLight("#fff", .5); fill.position.set(-8, 9, 20); scene.add(hemi, sun, sun.target, fill);
    sun.castShadow = true; sun.shadow.mapSize.set(1024, 1024); Object.assign(sun.shadow.camera, { left:-14, right:14, top:14, bottom:-14, near:1, far:80 }); sun.shadow.bias = -.0012; sun.shadow.normalBias = .035;
    const wind = { value:0 }, clay = clayMaterial(wind);
    const glow = new T.MeshBasicMaterial({ color:"#CBE8F6" }), junk = new Set();
    const mesh = (c, mat = clay, shadow = true) => { const m = new T.Mesh(c.build ? c.build() : c, mat); m.castShadow = shadow; m.receiveShadow = shadow; junk.add(m.geometry); return m; };

    /* sky and sea */
    const { uniforms:skyU, dome } = skyDome();
    dome.renderOrder = -10; scene.add(dome);
    const seaU = { deep:{ value:new T.Color() }, shallow:{ value:new T.Color() }, hor:skyU.hor, sunC:skyU.sunC, dir:{ value:new T.Vector3(0, 1, 0) }, night:skyU.night, t:skyU.t, R:{ value:9 }, shine:{ value:1 }, shift:{ value:0 }, line:{ value:.985 }, thin:{ value:0 } };
    const sea = new T.Mesh(new T.CircleGeometry(74, 72).rotateX(-Math.PI / 2), new T.ShaderMaterial({ uniforms:seaU,
      vertexShader:"varying vec3 w; void main(){ vec4 p = modelMatrix * vec4(position, 1.); w = p.xyz; gl_Position = projectionMatrix * viewMatrix * p; }",
      fragmentShader:`varying vec3 w; uniform vec3 deep, shallow, hor, sunC, dir; uniform float t, R, night, shine, shift, line, thin;
        float hs(vec2 p){ return fract(sin(dot(p, vec2(41.3, 289.1))) * 43758.5453); }
        float ns(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(hs(i), hs(i + vec2(1., 0.)), f.x), mix(hs(i + vec2(0., 1.)), hs(i + vec2(1., 1.)), f.x), f.y); }
        float fbm(vec2 p){ return ns(p) * .6 + ns(p * 2.3 + 7.) * .3 + ns(p * 4.9 + 3.) * .1; }
        float edge(float a){ return 1. + .07 * sin(2. * a + .6) + .05 * sin(3. * a + 2.) + .03 * sin(5. * a); }
        void main(){ float r = length(w.xz), a = atan(w.z, w.x), q = r / (R * edge(a)) - shift;
          float wob = sin(w.x * 1.7 + t * .7) * .5 + sin(w.z * 2.3 - t * .9 + w.x * .6) * .5;
          vec3 c = mix(shallow, deep, smoothstep(.96, 1.62, q + wob * .012));
          float ln = q - line - sin(t * .55) * .012 * (1. - thin) + wob * .006 + thin * (fbm(w.xz * 1.3) - .5) * .02;
          c = mix(c, vec3(1.), (1. - smoothstep(.0, mix(.022, .013, thin), abs(ln))) * mix(.85, .3, night));
          c = mix(c, vec3(1.), (1. - smoothstep(.0, .012, abs(q - 1.1 - fract(t * .06) * .16 + wob * .008))) * (1. - fract(t * .06)) * mix(.45, .14, night));
          vec2 e = vec2(.09, 0.), P = w.xz * vec2(.55, 1.5) + vec2(t * .12, t * .3); float n0 = fbm(P);
          vec3 n = normalize(vec3((n0 - fbm(P + e.xy)) * .8, 1., (n0 - fbm(P + e.yx)) * 1.5));
          vec3 v = normalize(cameraPosition - w); float s = pow(max(dot(reflect(-normalize(dir), n), v), 0.), 70.);
          c += sunC * s * shine; c = mix(c, hor, smoothstep(34., 73., r)); c += (n0 - .5) * .05 * (1. - smoothstep(20., 60., r));
          float al = mix(1., smoothstep(line - .02, line - .004, q) * mix(.5, 1., smoothstep(line, line + .12, q)), thin); gl_FragColor = vec4(c, al);
#include <colorspace_fragment>
        }` }));
    scene.add(sea);

    /* clouds, rain, snow */
    const clouds = new T.Group(), cloudMat = new T.MeshLambertMaterial({ vertexColors:true, emissive:"#ffffff", emissiveIntensity:.25 });
    [[-15, 9.5, -22, 1.5], [9, 12.5, -30, 1.9], [21, 8.4, -20, 1.2], [-3, 14, -36, 1.6], [-26, 12.5, -32, 1.8], [2, 10.4, -18, 1.1]].forEach(([x, y, z, k], i) => {
      const c = new Clay(); [[0, 0, 1], [1, -.12, .72], [-1, -.14, .76], [.45, .42, .7], [1.75, -.3, .42], [-1.75, -.3, .45]].forEach(([a, b, r]) => c.add(ball(r, 2), "#FFFFFF", { x:a, y:b, sy:.72 }));
      const m = mesh(c, cloudMat, false); m.scale.setScalar(k); m.position.set(x, y, z); m.userData.v = .16 + i * .03; clouds.add(m);
    });
    scene.add(clouds); junk.add(cloudMat);
    const N = 420, wetGeo = new T.BufferGeometry(), wp = new Float32Array(N * 6), rr = rng(7), drops = Array.from({ length:N }, () => [rr() * 40 - 20, rr() * 18, rr() * 34 - 20, .7 + rr() * .6]);
    wetGeo.setAttribute("position", new T.BufferAttribute(wp, 3)); const rain = new T.LineSegments(wetGeo, new T.LineBasicMaterial({ color:"#EAF6FF", transparent:true, opacity:.55 })); rain.frustumCulled = false; rain.visible = false; scene.add(rain);
    const flakeTex = dot(64, [[0, "rgba(255,255,255,1)"], [.5, "rgba(255,255,255,.9)"], [1, "rgba(255,255,255,0)"]]);
    const flakes = new T.Points(new T.BufferGeometry().setAttribute("position", new T.BufferAttribute(new Float32Array(N * 3), 3)), new T.PointsMaterial({ map:flakeTex, size:.42, transparent:true, depthWrite:false })); flakes.frustumCulled = false; flakes.visible = false; scene.add(flakes);
    function dot(n, stops) { const c = document.createElement("canvas"); c.width = c.height = n; const x = c.getContext("2d"), g = x.createRadialGradient(n / 2, n / 2, 0, n / 2, n / 2, n / 2); stops.forEach(([o, k]) => g.addColorStop(o, k)); x.fillStyle = g; x.fillRect(0, 0, n, n); const t = new T.CanvasTexture(c); junk.add(t); return t; }
    const glowTex = dot(64, [[0, "rgba(255,214,120,.95)"], [.3, "rgba(255,190,90,.38)"], [1, "rgba(255,170,80,0)"]]);
    const halo = new T.PointsMaterial({ map:glowTex, size:2.3, transparent:true, depthWrite:false, blending:T.AdditiveBlending, opacity:0 });

    /* the lighthouse beam */
    const beam = new T.Group(), beamMat = new T.MeshBasicMaterial({ vertexColors:true, transparent:true, blending:T.AdditiveBlending, depthWrite:false, side:T.DoubleSide, opacity:0 });
    for (const dir of [1, -1]) { const g = new T.ConeGeometry(1.7, 15, 20, 12, true).toNonIndexed(), p = g.attributes.position, col = new Float32Array(p.count * 3);
      for (let i = 0; i < p.count; i++) { const k = clamp((p.getY(i) + 7.5) / 15) ** 2.2; col[i * 3] = k; col[i * 3 + 1] = k * .86; col[i * 3 + 2] = k * .58; }
      g.setAttribute("color", new T.BufferAttribute(col, 3)); const m = new T.Mesh(g, beamMat); m.rotation.z = dir * Math.PI / 2; m.position.x = dir * 7.5; beam.add(m); junk.add(g); }
    beam.position.set(6.7, 0, -1.7); scene.add(beam);

    /* ---------------------------------------------------------- build the island from your things */
    let land = null, movers = [], spots = new Map(), marks = new Map(), sea2 = null, R = 9, fresh = null;
    const still = new T.Group(); root.add(still);
    function clear(g) { g.traverse(o => { if (o.geometry) { o.geometry.dispose(); junk.delete(o.geometry); } if (o.material?.map && o.material !== halo) { o.material.map.dispose(); o.material.dispose(); } }); g.clear(); }
    function terrain(season, snow) {
      const rings = 44, seg = 96, p = [], c = [], n = [], idx = [], G = { winter:["#B9CFB4","#A7C2AB"], spring:["#C4E0A8","#ACD29C"], summer:["#BADB9B","#A2CC90"], autumn:["#DDD39A","#C9C48C"] }[season].map(x => new T.Color(x));
      const sand = new T.Color("#F9E2C6"), wet = new T.Color("#E2C3A8"), way = new T.Color("#FBEBDA"), white = new T.Color("#FBFCFF"), q = new T.Color();
      for (let i = 0; i <= rings; i++) for (let j = 0; j < seg; j++) {
        const a = j / seg * Math.PI * 2, r = i / rings * R * 1.16 * wob(a), x = Math.cos(a) * r, z = Math.sin(a) * r, h = soil(x, z, R), e = .12;
        p.push(x, h, z); const nx = soil(x - e, z, R) - soil(x + e, z, R), nz = soil(x, z - e, R) - soil(x, z + e, R), l = Math.hypot(nx, 2 * e, nz); n.push(nx / l, 2 * e / l, nz / l);
        const m = .5 + .5 * Math.sin(x * .9 + Math.sin(z * 1.1) * 1.4); q.copy(G[0]).lerp(G[1], m);
        if (snow) q.lerp(white, .86);
        q.lerp(way, 1 - smooth(.3, .5, pathDist(x, z))); q.lerp(sand, 1 - (bay ? smooth(lerp(.26, .455, 1 - smooth(.8, 1.15, bend(a, SHORE))), lerp(.4, .5, 1 - smooth(.8, 1.15, bend(a, SHORE))), h) : smooth(.26, .4, h))); q.lerp(wet, 1 - smooth(-.06, .1, h)); c.push(q.r, q.g, q.b);
      }
      for (let i = 0; i < rings; i++) for (let j = 0; j < seg; j++) { const a = i * seg + j, b = i * seg + (j + 1) % seg, d = a + seg, e = b + seg; idx.push(a, b, d, b, e, d); }
      const g = new T.BufferGeometry(); g.setAttribute("position", new T.Float32BufferAttribute(p, 3)); g.setAttribute("normal", new T.Float32BufferAttribute(n, 3)); g.setAttribute("color", new T.Float32BufferAttribute(c, 3)); g.setAttribute("sway", new T.Float32BufferAttribute(new Float32Array(p.length / 3), 1)); g.setIndex(idx);
      return g;
    }
    function putMover(it, sp, g) {
      const grp = new T.Group(), r = rng(hash(it.id)); let tick = null;
      const paint = (geo, color) => { const m = new T.Mesh(geo, new T.MeshLambertMaterial({ color, side:T.DoubleSide, emissive:color, emissiveIntensity:.18 })); if (it.art) { const img = new Image(); img.onload = () => { const tx = new T.CanvasTexture(img); tx.colorSpace = T.SRGBColorSpace; m.material.map = tx; m.material.color.set("#fff"); m.material.emissive.set("#000"); m.material.needsUpdate = true; kick(); }; img.src = it.art; } m.castShadow = true; return m; };
      if (sp.kind === "boat") {
        const b = MOVERS.boat(hash(it.id + "hull")), k = .8 + g * .35, big = it.art ? 1.5 : 1; grp.add(mesh(b.still));
        const sail = paint(cloth([[0, .68, -.95 * big], [0, .68, .02], [0, 2.1 * big, .02], [0, 2.1 * big, -.3 * big]].map(([x, y, z]) => [z, y, x])), it.art ? "#fff" : [CREAM, "#FFE1DB", "#FFF1B8"][hash(it.id) % 3]); sail.rotation.y = -Math.PI / 2 + .35; grp.add(sail);
        const jib = paint(cloth([[.12, .68, 0], [.85, .55, 0], [.12, 1.9, 0]]), [CORAL, SUN, SKY][hash(it.id) % 3]); jib.rotation.y = -Math.PI / 2; grp.add(jib);
        grp.scale.setScalar(k); grp.position.set(sp.x, 0, sp.z); grp.rotation.y = sp.ry; const ph = r() * 6;
        tick = (t) => { grp.position.y = -.04 + Math.sin(t * .9 + ph) * .05; grp.rotation.z = Math.sin(t * .8 + ph) * .05; grp.rotation.x = Math.sin(t * .6 + ph) * .03; };
      } else if (sp.kind === "mill") {
        const m = MOVERS.mill(g), y = soil(sp.x, sp.z, R); grp.add(mesh(m.still)); const bl = mesh(m.blades); bl.position.set(...m.hub); grp.add(bl); grp.position.set(sp.x, y - .05, sp.z); grp.rotation.y = (sp.ry % 1) - .5; const v = .5 + r() * .5;
        tick = (t, dt) => { bl.rotation.z -= dt * v; };
      } else if (sp.kind === "sheep") {
        const m = MOVERS.sheep(g), y = soil(sp.x, sp.z, R); grp.add(mesh(m.still)); grp.position.set(sp.x, y, sp.z); grp.rotation.y = sp.ry; const ph = r() * 20;
        tick = (t) => { const c = (t + ph) % 11, hop = c < .5 && st.night < .6 ? Math.sin(c / .5 * Math.PI) : 0; grp.position.y = y + hop * .35; grp.rotation.z = hop * .12 - (st.night > .6 ? 0 : Math.max(0, Math.sin((t + ph) * .5)) * .1); };
      } else if (sp.kind === "kite") {
        const y = soil(sp.x, sp.z, R), hgt = 3.4 + (hash(it.id) % 20) * .09 + g, col = [CORAL, SUN, "#3E8FD0"][(movers.length + hash(it.id) % 2) % 3], k = .74 + g * .2;
        const kite = paint(cloth([[0, -.95, 0], [.68, .16, 0], [0, .78, .0], [-.68, .16, 0]]), it.art ? "#fff" : col); kite.scale.setScalar(k); grp.add(kite);
        const tail = [0, 1, 2].map(i => { const b = mesh(new Clay().add(ball(.09, 0), [SUN, CREAM, CORAL][i]), clay, false); grp.add(b); return b; });
        const line = new T.LineSegments(new T.BufferGeometry().setAttribute("position", new T.BufferAttribute(new Float32Array(6), 3)), new T.LineBasicMaterial({ color:"#FFFFFF", transparent:true, opacity:.65 })); line.frustumCulled = false; grp.add(line); const ph = r() * 6;
        grp.position.set(sp.x, y, sp.z);
        tick = (t) => { const kx = .9 + Math.sin(t * .6 + ph) * .5, ky = hgt + Math.sin(t * .9 + ph) * .3; kite.position.set(kx, ky, 0); kite.rotation.set(-.12, Math.sin(t * .5 + ph) * .3, -.3 + Math.sin(t * .8 + ph) * .16); tail.forEach((b, i) => b.position.set(kx - .24 - Math.sin(t * 1.6 + ph + i) * .1 - i * .05, ky - 1.1 * k - i * .3, 0)); const a = line.geometry.attributes.position; a.setXYZ(0, 0, 0, 0); a.setXYZ(1, kx, ky, 0); a.needsUpdate = true; };
      } else if (sp.kind === "paperboat") { grp.add(mesh(MOVERS.paperboat().still)); grp.position.set(sp.x, 0, sp.z); grp.rotation.y = sp.ry; tick = (t) => { grp.position.y = Math.sin(t + sp.x) * .05; grp.rotation.z = Math.sin(t * .9) * .07; }; }
      grp.userData.id = it.id; tick(0, 0);
      return { grp, tick };
    }
    function rebuild() {
      clear(still); movers = []; R = reach(st.things.length); spots = layout(st.things);
      const season = seasonOf(st.sky.month ?? 5), ctx = { season, snow:!!st.sky.snow }, c = new Clay(), l = new Clay(), lights = [];
      land = mesh(terrain(season, st.sky.snow)); land.castShadow = true; still.add(land); seaU.R.value = R;
      const put = (kind, x, z, ry, g, id, k = 1) => { const y = soil(x, z, R) - .04, r = rng(hash(id)), n0 = l.p.length; c.at(x, y, z, ry, k); l.at(x, y, z, ry, k); BUILD[kind](c, l, g, r, ctx); for (let i = n0; i < l.p.length; i += 108) lights.push(l.p[i], l.p[i + 1], l.p[i + 2]); };
      put("home", -1.6, 1.3, .12, 1, "home"); put("lighthouse", 6.7, -1.7, -.5, 1, "lh"); beam.position.y = soil(6.7, -1.7, R) + 3.38;
      { const a = bay ? 2.32 : Math.atan2(6.6, -2.6), r = R * wob(a) * (bay ? .66 : .93); c.at(Math.cos(a) * r, bay ? .06 : -.1, Math.sin(a) * r, -.36, bay ? .8 : 1); BUILD.jetty(c); marks = new Map([["home", { x:-1.6, z:1.3, up:1.5 }], ["lh", { x:6.7, z:-1.7, up:2.7 }], ["jetty", { x:Math.cos(a) * r, z:Math.sin(a) * r, up:.4 }]]); }
      if (!opts.scene) { const a = .46, [x, z] = beach(a, .875, R); put("post", x, z, .7, st.mail ? 1 : 0, "post"); marks.set("post", { x, z, up:1.1 }); } // by the water, where nothing else ever stands
      [[-3.6, .1, .5], [-6.1, -3.2, .8], [-5.2, -5, .55], [-1.4, -5.8, .7], [4.6, -5.4, .85], [2.6, -5.9, .4]].forEach(([x, z, g], i) => put("tree", x, z, i, g * .8, "wild" + i + (i === 2 ? "a" : "")));
      { const q = rng(11); for (let i = 0; i < 46; i++) { const a = q() * 6.283, r = Math.sqrt(q()) * R * .8 * wob(a), x = Math.cos(a) * r, z = Math.sin(a) * r; if (pathDist(x, z) < .55 || soil(x, z, R) < .36) continue; c.at(x, soil(x, z, R), z, q() * 6, .7 + q() * .5);
        if (i % 3) c.add(cone(.05, .3, 4), "#7DB57E", { x:-.06, y:.1, rz:.3, sway:1 }).add(cone(.05, .38, 4), "#8CC48A", { y:.14, sway:1 }).add(cone(.05, .28, 4), "#7DB57E", { x:.07, y:.1, rz:-.3, sway:1 });
        else c.add(ball(.075, 1), [CREAM, SUN, "#FFB3A6"][i % 9 / 3], { y:.16, sy:.6 }).add(cyl(.012, .012, .16, 4), "#7DB57E", { y:.07 }); } } [[.9, 0], [2.2, 1], [3.9, 2], [5.4, 3], [-1.1, 4]].forEach(([a, i]) => { const r = R * wob(a) * 1.02; put("rock", Math.cos(a) * r, Math.sin(a) * r, i, 1, "rock" + i, .8); });
      let nm = 0;
      for (const it of st.things) {
        const sp = spots.get(it.id), g = grown(it.days ?? 0); if (fresh && fresh.id === it.id) continue;
        if (opts.scene) { const a = Math.atan2(sp.z, sp.x), q = Math.hypot(sp.x, sp.z), at = opts.scene === "shore" ? SHORE : FIGURE, off = bend(a, at); if (opts.scene === "shore" ? off < .95 && q > R * .2 : off < .42 && q > R * 1.02) continue; } // keep the view free
        if (BUILD[sp.kind]) put(sp.kind, sp.x, sp.z, sp.ry, g, it.id); else if (nm++ < 44) { const m = putMover(it, sp, g); still.add(m.grp); movers.push(m); }
      }
      still.add(mesh(c)); if (!l.empty) { const m = mesh(l, glow, false); still.add(m); }
      const pg = new T.BufferGeometry(); pg.setAttribute("position", new T.Float32BufferAttribute(lights, 3)); const pts = new T.Points(pg, halo); still.add(pts);
      if (fresh) setFresh(fresh.id);
      gl.shadowMap.needsUpdate = true;
    }
    /* the goals around the island, built the first time someone looks that far */
    let calling = false; async function archipelago(show) {
      if (!show) { if (sea2) sea2.group.visible = false; return; } if (sea2) { sea2.group.visible = true; sea2.tags.visible = !st.isle; return; } if (calling || !st.isles.length) return; calling = true;
      const { isles } = await import("./isles.js"); calling = false; if (st.gone) return; sea2 = isles(st.isles, { R, wob, clay, glow, season:seasonOf(st.sky.month ?? 5), snow:!!st.sky.snow }); scene.add(sea2.group); sea2.group.visible = st.view === "far"; sea2.tags.visible = !st.isle; kick(); env.emit("isles", { n:st.isles.length });
    }
    env.onClean(() => { st.gone = true; sea2?.dispose(); });
    function single(it) {
      const sp = spots.get(it.id), g = grown(it.days ?? 0), grp = new T.Group();
      if (BUILD[sp.kind]) { const c = new Clay(), l = new Clay(); BUILD[sp.kind](c, l, g, rng(hash(it.id)), { season:seasonOf(st.sky.month ?? 5), snow:!!st.sky.snow }); grp.add(mesh(c)); if (!l.empty) grp.add(mesh(l, glow, false)); grp.position.set(sp.x, soil(sp.x, sp.z, R) - .04, sp.z); grp.rotation.y = sp.ry; return { grp, tick:null }; }
      return putMover(it, sp, g);
    }
    function setFresh(id) { const it = st.things.find(x => x.id === id); if (!it) return; const m = single(it); fresh = { id, ...m, y:m.grp.position.y, k:m.grp.scale.x }; still.add(m.grp); }

    /* ---------------------------------------------------------- light and weather */
    function applySky() {
      const s = st.clock != null ? st.clock : st.sky.s, L = lightAt(s), D = sunDir(((s % 2) + 2) % 2), grey = clamp((st.sky.cloud || 0) * .75 + (st.sky.fog ? .5 : 0)), mist = new T.Color("#C9CEDC").multiplyScalar(lerp(1, .22, L.night));
      st.night = L.night; const soft = (c, k = 1) => c.lerp(mist, grey * .62 * k);
      const dk = 1 - st.dim * .93;
      skyU.top.value.copy(soft(L.top)).multiplyScalar(dk); skyU.hor.value.copy(soft(L.hor)).multiplyScalar(dk); skyU.sunC.value.copy(L.sun).multiplyScalar(dk); st.sun = D.v; seaU.dir.value.copy(D.v); seaU.dir.value.y = Math.max(.02, D.v.y); skyU.night.value = L.night; skyU.day.value = D.day ? 1 : 0; skyU.veil.value = grey;
      seaU.deep.value.copy(soft(L.deep, .8)).multiplyScalar(dk); seaU.shallow.value.copy(soft(L.shallow, .5)).multiplyScalar(dk); if (bay) seaU.shallow.value.copy(seaU.deep.value).lerp(new T.Color("#A9E2E6").multiplyScalar(dk * lerp(1, .55, L.night)), .62); /* the shallows never look like sand */ seaU.shine.value = (1 - grey) * (D.day ? .9 : .5) * dk;
      hemi.color.copy(L.up); hemi.groundColor.copy(L.down); hemi.intensity = (L.ai + grey * .5 * (1 - L.night)) * dk; sun.color.copy(L.sun); sun.intensity = L.si * (1 - grey * .72) * dk; fill.color.copy(L.sun).lerp(L.up, .55); fill.intensity = lerp(.35, 1.15, smooth(.8, .97, ((s % 2) + 2) % 2 > 1.9 ? .97 : clamp(((s % 2) + 2) % 2))) * lerp(1, .55, L.night) * dk;
      const v = D.v.clone(); v.y = Math.max(v.y, .16); sun.position.copy(v.normalize().multiplyScalar(34));
      glow.color.set("#BFE3F4").lerp(new T.Color("#FFDC7A"), smooth(.25, .8, L.night + grey * .2)).multiplyScalar(lerp(1, .8, st.dim)); halo.opacity = smooth(.3, 1, L.night) * .8 * (1 - st.dim * .6);
      cloudMat.emissiveIntensity = lerp(.3, .02, L.night) * dk; cloudMat.color.set("#fff").lerp(mist, grey * .5);
      rain.visible = !!st.sky.wet && !st.sky.snow; flakes.visible = !!st.sky.snow; clouds.children.forEach((c, i) => { c.visible = i < 2 + Math.round((st.sky.cloud ?? .3) * 4); });
      scene.fog = st.sky.fog ? new T.Fog(skyU.hor.value, 40, 110) : null; gl.shadowMap.needsUpdate = true;
      const a = skyU.top.value, b = skyU.hor.value, lum = .5 * (.2126 * (a.r + b.r) + .7152 * (a.g + b.g) + .0722 * (a.b + b.b)); env.emit("sky", { dark:lum < .2, top:"#" + skyU.top.value.getHexString(), sea:"#" + seaU.deep.value.getHexString(), lum });
    }

    /* ---------------------------------------------------------- camera */
    const C = { x:.5, y:.36, near:1, tilt:15, yaw:0, ry:0, fx:0, fz:0, fy:0 }, goal = { ...C }; let move = null, W = 1, H = 1;
    function aim(name, ms = 900, focus = null) {
      const v = VIEWS[name] || VIEWS.now; st.view = name; Object.assign(goal, { x:.5, ry:name === "explore" || name === "far" ? C.ry : 0 }, v, { fx:0, fz:0, fy:0 });
      if (focus && at(focus)) { const s = at(focus); goal.fx = s.x; goal.fz = s.z; goal.fy = (s.kind === "kite" ? 3 : 0) + (BUILD[s.kind] || s.kind !== "boat" ? soil(s.x, s.z, R) : 0) - .3; if (name === "explore") { goal.near = 1.6; goal.y = .42; goal.fx *= .8; goal.fz *= .8; } }
      // walk around the island until the thing is on the near side, the short way round
      if (goal.fx || goal.fz) { const want = Math.atan2(goal.fx, goal.fz) * .92 - st.yaw; goal.ry = C.ry + ((want - C.ry + Math.PI) % (2 * Math.PI) + 2 * Math.PI) % (2 * Math.PI) - Math.PI; }
      if (name === "light") { goal.fx = 3.6; goal.fz = -.6; goal.fy = 2; }
      if (name === "far") { goal.fx = goal.fz = goal.fy = 0; const s = focus && sea2?.spots.get(focus); if (s) { goal.near = 1.75; goal.fx = s.x * .9; goal.fz = s.z * .9; goal.fy = 1.2; const want = Math.atan2(s.x, s.z) * .8 - st.yaw; goal.ry = C.ry + ((want - C.ry + Math.PI) % (2 * Math.PI) + 2 * Math.PI) % (2 * Math.PI) - Math.PI; } }
      st.isle = name === "far" ? focus : null; if (name === "far" || sea2) archipelago(name === "far");
      if (opts.frame) Object.assign(goal, opts.frame);
      if (env.reduced || !ms) { Object.assign(C, goal, { yaw:C.yaw }); move = null; place(); return; }
      move = { from:{ ...C }, t:0, len:ms / 1000 };
    }
    function place() {
      if (opts.scene) {
        const shore = opts.scene === "shore", a = shore ? SHORE : FIGURE, dir = [Math.cos(a), Math.sin(a)], asp = W / H, [px, pz] = beach(a, shore ? .6 : .875, R), sway = Math.sin(wind.value * .23) * .05;
        cam.fov = shore ? 52 : 40; cam.aspect = asp;
        if (shore) { const x = px - dir[0] * 2.5, z = pz - dir[1] * 2.5, y = soil(px, pz, R) + 2.25; cam.position.set(x + sway, y, z); cam.lookAt(px + dir[0] * 6, y - 2.55, pz + dir[1] * 6); cam.clearViewOffset(); }
        else { const near = Math.max(opts.room ? 4.1 : 4.7, (opts.room ? .82 : 1.42) / Math.tan(Math.atan(Math.tan(20 * Math.PI / 180) * asp))) * (1 - .56 * st.close), g = soil(px, pz, R), sx = -dir[1], sz = dir[0]; cam.position.set(px + dir[0] * near + sx * (.7 + sway * 3), g + lerp(1.75, 1.72, st.close), pz + dir[1] * near + sz * .7); cam.lookAt(px, g + lerp(opts.room ? .82 : .72, 1.44, st.close), pz); cam.setViewOffset(W, H, 0, (.5 - (opts.at ?? .36)) * H, W, H); }
        cam.updateProjectionMatrix(); cam.updateMatrixWorld(); const out2 = Math.hypot(cam.position.x, cam.position.z);
        skyU.line.value = -Math.sin(Math.atan2(cam.position.y, shore ? 70 - out2 : 66 + out2));
        const hz = Math.asin(skyU.line.value), D = st.sun, l = Math.hypot(D?.x ?? 0, D?.z ?? 1) || 1, e = Math.asin(clamp(D?.y ?? .5, -1, 1)) + hz; skyU.dir.value.set((D?.x ?? 0) / l * Math.cos(e), Math.sin(e), (D?.z ?? -1) / l * Math.cos(e)); dome.position.copy(cam.position); clouds.rotation.y = shore ? Math.PI : 0; return;
      }
      const asp = W / H, wide = clamp((asp - .62) / .9), hf = Math.atan(Math.tan(18 * Math.PI / 180) * asp), fit = Math.max((R * 1.12) / Math.tan(hf), lerp(46, 50, wide)), d = fit / C.near;
      const tilt = C.tilt * Math.PI / 180, yaw = st.yaw + C.yaw + C.ry, tx = C.fx, tz = C.fz, ty = 1 + C.fy;
      cam.aspect = asp; cam.position.set(tx + Math.sin(yaw) * Math.cos(tilt) * d, ty + Math.sin(tilt) * d, tz + Math.cos(yaw) * Math.cos(tilt) * d); cam.lookAt(tx, ty, tz);
      const aside = st.view === "explore" && H < 500 && asp > 1.4 ? .2 : 0; // on a phone held sideways the card stands on the right
      cam.setViewOffset(W, H, (.5 - C.x + aside) * W, (.5 - C.y) * H, W, H); cam.updateProjectionMatrix(); cam.updateMatrixWorld();
      skyU.line.value = -Math.sin(Math.atan2(cam.position.y, Math.hypot(cam.position.x, cam.position.z) + 66)) + .0;
      { const hz = Math.asin(skyU.line.value), e = Math.asin(clamp(st.sun?.y ?? .5, -1, 1)) + hz, c = Math.cos(e), l = Math.hypot(st.sun?.x ?? 0, st.sun?.z ?? 1) || 1; skyU.dir.value.set((st.sun?.x ?? 0) / l * c, Math.sin(e), (st.sun?.z ?? -1) / l * c); }
      dome.position.copy(cam.position); clouds.rotation.y = yaw;
    }
    const kick = () => { if (env.host.dataset.state !== "gone") { place(); gl.render(scene, cam); } };

    /* ---------------------------------------------------------- frames */
    let idle = 0;
    function frame(dt, t) {
      wind.value = t; skyU.t.value = t; idle += dt;
      if (move) { move.t += dt; const k = inOut(clamp(move.t / move.len)); for (const n of ["x", "y", "ry", "near", "tilt", "fx", "fz", "fy"]) C[n] = lerp(move.from[n], goal[n], k); if (move.t >= move.len) move = null; }
      if (st.close !== st.closer) st.close = Math.abs(st.closer - st.close) < .002 ? st.closer : st.close + (st.closer - st.close) * (1 - Math.exp(-dt * 6));
      if (!drag) { st.yaw += st.spin * dt; st.spin *= Math.exp(-dt * 3.2); if (Math.abs(st.spin) < .002) st.spin = 0; if (st.view !== "explore" && !st.spin) st.yaw = lerp(st.yaw, 0, 1 - Math.exp(-dt * 1.2)); }
      C.yaw = Math.sin(t * .11) * .07;
      movers.forEach(m => m.tick(t, dt)); clouds.children.forEach(c => { c.position.x += c.userData.v * dt * .6; if (c.position.x > 34) c.position.x = -34; });
      if (rain.visible) { drops.forEach((d, i) => { d[1] -= dt * 17 * d[3]; if (d[1] < 0) d[1] += 18; const o = i * 6; wp[o] = d[0]; wp[o + 1] = d[1]; wp[o + 2] = d[2]; wp[o + 3] = d[0] + .05; wp[o + 4] = d[1] + .55; wp[o + 5] = d[2]; }); wetGeo.attributes.position.needsUpdate = true; }
      if (flakes.visible) { const a = flakes.geometry.attributes.position; drops.forEach((d, i) => { d[1] -= dt * 1.3 * d[3]; if (d[1] < 0) d[1] += 18; a.setXYZ(i, d[0] + Math.sin(t * .7 + i) * .6, d[1], d[2]); }); a.needsUpdate = true; }
      if (halo2.visible) { const k = 1.05 + Math.sin(t * 2) * .06; halo2.scale.set(k, 1, k); }
      if (st.beam) st.beam(dt, t); else { beam.rotation.y = t * .42; beamMat.opacity = smooth(.6, 1, st.night) * .3; }
      if (fresh?.anim) {
        const a = fresh.anim; a.t += dt; const g = fresh.grp, fall = clamp(a.t / .5), y0 = a.from;
        g.position.y = lerp(y0, fresh.y, fall * fall); const q = clamp((a.t - .5) / .55), sq = a.t < .5 ? 1.1 : lerp(.55, 1, outBack(q)); g.scale.set(fresh.k * (a.t < .5 ? .92 : lerp(1.35, 1, outBack(q))), fresh.k * sq, fresh.k * (a.t < .5 ? .92 : lerp(1.35, 1, outBack(q))));
        if (!a.hit && a.t >= .5) { a.hit = true; puff.visible = true; a.onLand?.(); gl.shadowMap.needsUpdate = true; }
        if (a.hit) { const k = clamp((a.t - .5) / .9); puff.children.forEach((p, i) => { const an = i / 14 * Math.PI * 2, r = .5 + out(k) * 1.9; p.position.set(g.position.x + Math.cos(an) * r, fresh.y + .15 + Math.sin(k * Math.PI) * (.5 + (i % 3) * .3), g.position.z + Math.sin(an) * r); p.scale.setScalar((1 - k) * (.7 + (i % 3) * .3)); }); }
        gl.shadowMap.needsUpdate = true;
        if (a.t > 1.5) { fresh.anim = null; puff.visible = false; const f = a.done; f?.(); }
      } else if (fresh?.tick) fresh.tick(t, dt);
      kick();
    }
    /* a soft ring of light around the thing that is being looked at */
    const halo2 = new T.Mesh(new T.TorusGeometry(1, .045, 8, 48).rotateX(Math.PI / 2), new T.MeshBasicMaterial({ color:"#FFE08A", transparent:true, opacity:.9 })); halo2.visible = false; scene.add(halo2);
    const at = (id) => spots.get(id) || marks.get(id);
    function mark(id) { const s = id && at(id); halo2.visible = !!s; if (s) halo2.position.set(s.x, s.kind === "boat" || s.kind === "paperboat" ? .06 : soil(s.x, s.z, R) + .1, s.z); }
    const puff = new T.Group(); for (let i = 0; i < 14; i++) puff.add(mesh(new Clay().add(ball(.17, 1), ["#FFFFFF", SUN, "#FFE1DB"][i % 3]), clay, false)); puff.visible = false; scene.add(puff);

    /* ---------------------------------------------------------- touch: drag to look around, tap to remember */
    let drag = null;
    const inPlace = (e) => e.target.closest?.("[data-place]") && !e.target.closest("button, a, input");
    env.on(document, "pointerdown", (e) => { if (!inPlace(e) || drag) return; drag = { id:e.pointerId, x:e.clientX, y:e.clientY, x0:e.clientX, y0:e.clientY, t:performance.now(), v:0 }; st.spin = 0; });
    env.on(document, "pointermove", (e) => { if (!drag || e.pointerId !== drag.id) return; const dx = e.clientX - drag.x, now = performance.now(); drag.v = lerp(drag.v, -dx / Math.max(W, 390) * 3.4 / Math.max(.008, (now - drag.t) / 1000), .5); drag.t = now; drag.x = e.clientX; st.yaw -= dx / Math.max(W, 390) * 3.4; if (st.view !== "explore" && st.view !== "far") st.yaw = clamp(st.yaw, -.9, .9); if (env.reduced) kick(); });
    const drop = (e) => {
      if (!drag || e.pointerId !== drag.id) return; const d = drag; drag = null; const far = Math.hypot(e.clientX - d.x0, e.clientY - d.y0);
      if (e.type === "pointerup" && far < 8) return pickAt(e.clientX, e.clientY);
      if (!env.reduced && performance.now() - d.t < 60) st.spin = clamp(d.v, -3, 3);
    };
    env.on(document, "pointerup", drop); env.on(document, "pointercancel", drop);
    const screen = (id) => { const s = at(id); if (!s) return null; const up = s.up || s.kind === "kite" ? 4 : s.kind === "house" || s.kind === "tree" ? 1.3 : .7, v = new T.Vector3(s.x, (s.kind === "boat" || s.kind === "paperboat" ? 0 : soil(s.x, s.z, R)) + up, s.z), far = v.distanceTo(cam.position); v.project(cam); const b = env.host.getBoundingClientRect(); return { x:b.left + (v.x + 1) / 2 * b.width, y:b.top + (1 - v.y) / 2 * b.height, far }; };
    function pickAt(x, y) {
      if (st.view === "far") { let isle = null, near = 64; const b = env.host.getBoundingClientRect(); for (const [id, s] of sea2?.spots || []) { const v = new T.Vector3(s.x, s.y, s.z).project(cam), d = Math.hypot(b.left + (v.x + 1) / 2 * b.width - x, b.top + (1 - v.y) / 2 * b.height - y); if (d < near) { near = d; isle = id; } } const m = new T.Vector3(0, 1, 0).project(cam); env.emit("pick", { thing:null, isle, main:!isle && Math.hypot(b.left + (m.x + 1) / 2 * b.width - x, b.top + (1 - m.y) / 2 * b.height - y) < 90, view:"far" }); return; }
      let best = null, top = 38; for (const it of [...st.things, ...[...marks.keys()].map(id => ({ id }))]) { const p = screen(it.id), d = Math.hypot(p.x - x, p.y - y) + p.far * .02; if (d < top) { top = d; best = it; } }
      env.emit("pick", { thing:best?.id || null, view:st.view });
    }

    /* ---------------------------------------------------------- life */
    let ro = 0, detail = 2;
    /* a phone that can't keep up gets fewer pixels, not fewer things */
    env.onSlow((again) => { detail = detail > 1.3 ? 1.25 : 1; resize(); if (detail > 1) again(); else { sun.shadow.mapSize.set(512, 512); sun.shadow.map?.dispose(); sun.shadow.map = null; gl.shadowMap.needsUpdate = true; } env.emit("slow", { detail }); });
    /* phones take the graphics away from an app in the background; when they come back, everything is drawn anew */
    env.on(canvas, "webglcontextlost", (e) => { e.preventDefault(); env.host.classList.add("lost"); });
    env.on(canvas, "webglcontextrestored", () => { env.host.classList.remove("lost"); gl.shadowMap.needsUpdate = true; applySky(); kick(); });
    function resize() { const s = env.size(); W = s.w; H = s.h; gl.setPixelRatio(Math.min(devicePixelRatio || 1, W > 900 ? 1.5 : 2, detail)); gl.setSize(W, H, false); kick(); }
    rebuild(); applySky(); aim(st.view, 0);
    env.onResize(() => { cancelAnimationFrame(ro); ro = requestAnimationFrame(resize); });
    const live = () => { if (!env.reduced) env.loop(frame, 30); };
    return {
      start() { resize(); live(); env.emit("ready", {}); },
      resume() { kick(); },
      update(o) { let build = false; if (o.mail != null && o.mail !== st.mail) { st.mail = o.mail; build = true; } if (o.isles && JSON.stringify(o.isles) !== JSON.stringify(st.isles)) { st.isles = o.isles; if (sea2) { scene.remove(sea2.group); sea2.dispose(); sea2 = null; if (st.view === "far") archipelago(true); } } if (o.things && (o.things.length !== st.things.length || JSON.stringify(o.things) !== JSON.stringify(st.things))) { st.things = o.things; build = true; } if (o.sky) { const was = st.sky; st.sky = { ...o.sky }; if (seasonOf(was.month ?? 5) !== seasonOf(o.sky.month ?? 5) || !!was.snow !== !!o.sky.snow) build = true; } if (build) { fresh = null; rebuild(); } applySky(); if (o.view && o.view !== st.view) aim(o.view); if (env.reduced || build) kick(); },
      /* put the island into the gap a screen leaves for it: y is its middle (0 to 1 of the height), room is the gap in pixels */
      fit(y, room, x = .5, across = W) { VIEWS.now.y = clamp(y, .15, .7); VIEWS.now.x = x; const need = room / H, base = .3 * Math.min(1, W / H / .46); VIEWS.now.near = W > 900 ? clamp(across / W * 1.75, .7, 1.2) : clamp(need / base, .62, 1.06); if (st.view === "now") { Object.assign(goal, VIEWS.now); if (!move) Object.assign(C, goal, { yaw:C.yaw }); kick(); } },
      view:(name, ms, focus) => { aim(name, ms, focus); if (env.reduced) kick(); },
      /* the timer: moves the light to any moment of the day, null returns to the real one */
      clock(s) { st.clock = s; applySky(); if (env.reduced) kick(); },
      dim(v) { st.dim = clamp(v); applySky(); if (env.reduced) kick(); },
      /* the lighthouse breathes: strength 0 to 1, and where the beam points */
      breathe(fn) { st.beam = fn ? (dt, t) => { const b = fn(t); beamMat.opacity = b.on * .42; beam.rotation.y = b.turn; } : null; },
      plant(it, done, onLand) {
        if (!st.things.some(x => x.id === it.id)) st.things = [...st.things, it];
        fresh = { id:it.id }; rebuild();
        if (env.reduced) { aim("plant", 0, it.id); kick(); onLand?.(); done?.(); return; }
        fresh.grp.position.y = fresh.y + 7; aim("plant", 1250, it.id); fresh.anim = { t:-.75, from:fresh.y + 7, done, onLand };
      },
      /* time that passed while someone was away, played back once */
      regrow(days) { if (env.reduced || !days) return; const all = st.things, N = 8; let i = 0; const at = (k) => { st.things = all.map(t => ({ ...t, days:Math.max(0, t.days - days * (1 - k)) })); fresh = null; rebuild(); }; at(0); const go = () => { i++; if (i >= N) { st.things = all; rebuild(); return; } at(i / N); env.after(330, go); }; env.after(1300, go); },
      settle() { const id = fresh?.id; fresh = null; rebuild(); mark(id); kick(); },
      mark:(id) => { mark(id); kick(); },
      only(ids) { const all = st.all || (st.all = st.things); st.things = ids ? all.filter(x => ids.includes(x.id)) : all; if (!ids) st.all = null; fresh = null; rebuild(); },
      screen, get things() { return st.things; }, get info() { return { calls:gl.info.render.calls, triangles:gl.info.render.triangles }; },
      /* a guest on the beach: the figure that moves with you */
      stand(group) { const [x, z] = beach(FIGURE, .875, R); group.position.set(x, soil(x, z, R), z); group.rotation.y = Math.PI / 2 - FIGURE; scene.add(group); return group; },
      /* 0 shows the whole guest, 1 the face */
      closer(k) { st.closer = k; if (env.reduced) { st.close = k; kick(); } },
      get shadow() { return () => { gl.shadowMap.needsUpdate = true; }; }, kick:() => kick(), clay,
      /* the sea at any height, from low to high tide, and how dark the sand is that it just left */
      tide(y, wetTo = -9, damp = 0) { sea.position.y = y; seaU.shift.value = tideLine(y) - tideLine(0); seaU.line.value = tideLine(0) + .004; seaU.thin.value = 1; sea.material.transparent = true; clay.userData.wet.value = wetTo; clay.userData.damp.value = damp; if (env.reduced) kick(); },
      /* n shells in reach of the highest wave */
      shells(n) { const out = []; for (let i = 0; i < n; i++) { const c = new Clay(), l = new Clay(), a = SHORE + (i - (n - 1) / 2) * .052, [x, z] = beach(a, .672 + (i % 2) * .022, R); BUILD.shell(c, l, 1, rng(hash("shell" + i)), {}); const m = mesh(c); m.position.set(x, soil(x, z, R) + .01, z); m.rotation.y = i * 1.7; m.scale.setScalar(.62); scene.add(m); out.push(m); } gl.shadowMap.needsUpdate = true; return out; },
      /* the usual colour of the picture at this height, as red, green, blue: the middle one of eleven, so a lamp or a cloud does not count */
      edge(y) { kick(); const c = document.createElement("canvas"), k = canvas.width / W; c.width = 11; c.height = 1; const x = c.getContext("2d"); x.drawImage(canvas, 0, Math.min(H - 2, Math.max(0, y - 1)) * k, canvas.width, 2 * k, 0, 0, 11, 1); const d = x.getImageData(0, 0, 11, 1).data; return Array.from({ length:11 }, (_, i) => [...d.slice(i * 4, i * 4 + 3)]).sort((a, b) => a[0] + a[1] + a[2] - b[0] - b[1] - b[2])[5]; },
      poster(w = 240) { kick(); const c = document.createElement("canvas"); c.width = w; c.height = Math.round(w * H / W); c.getContext("2d").drawImage(canvas, 0, 0, c.width, c.height); return c.toDataURL("image/webp", .6); },
      destroy() { clear(still); junk.forEach(g => g.dispose()); scene.traverse(o => { o.geometry?.dispose(); o.material?.dispose?.(); }); gl.dispose(); gl.forceContextLoss(); },
    };
  },
};
