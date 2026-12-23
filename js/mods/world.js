/* Your place: one small island in 3D, in the light and weather of your own city.
   It is built from the list of good things you did. Time makes them grow. */
import * as T from "../../vendor/three.js";
import { BUILD, MOVERS, Clay, INK, CORAL, SUN, SKY, CREAM, DARKWOOD, ball, box, cone, cyl, cloth, hash, rng, seasonOf } from "./place-things.js";

const lerp = (a, b, k) => a + (b - a) * k, clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const smooth = (a, b, v) => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t); };
const outBack = (t) => 1 + 2.2 * (t - 1) ** 3 + 1.2 * (t - 1) ** 2, inOut = (t) => t < .5 ? 4 * t ** 3 : 1 - (-2 * t + 2) ** 3 / 2, out = (t) => 1 - (1 - t) ** 4;

/* the light through a whole day: 0 sunrise, 1 sunset, 2 the next sunrise */
const LIGHT = [
  [0,    "#8AA9E4","#FFC4A6","#FFB083",2.5, "#D9CFF2","#EDBBB0",1.7, "#6E9AD6","#F6CDBE", .15],
  [.12,  "#79C4F2","#FFEADD","#FFE4BF",3.1, "#E6F0FB","#F0D9CB",1.9, "#58B4E4","#C3EAF0", 0],
  [.5,   "#58BBF0","#DBF2FB","#FFF6E6",3.3, "#E8F4FC","#EFE0CF",2.0, "#4FB2E6","#B5EAF0", 0],
  [.82,  "#69B8E8","#FFE7C9","#FFDDA0",3.2, "#E6EAF8","#F0D4BC",1.8, "#55A9DE","#C8E6E2", 0],
  [.93,  "#7FA2DC","#FFC582","#FFB15C",3.1, "#F2DCE6","#F3C3A4",2.5, "#5C92D0","#F4CFAE", .1],
  [1,    "#6C78C2","#FF9468","#FF8A52",2.5, "#DDBBDD","#DFA097",2.4, "#5674BC","#F2A98F", .35],
  [1.06, "#3C4686","#E88C94","#C08BCB",1.2, "#A9A2E2","#9C7BA6",2.1, "#39508F","#A98AB4", .75],
  [1.14, "#121A36","#2C3E75","#A9BEF6",1.15,"#8C9CE0","#56609A",1.9,"#1B2C5C","#42609C", 1],
  [1.86, "#121A36","#2C3E75","#A9BEF6",1.15,"#8C9CE0","#56609A",1.9,"#1B2C5C","#42609C", 1],
  [1.95, "#4A5BA0","#EBA6A2","#CDA6D4",1.3, "#C0B6E8","#B08BA6",2.0, "#4766A8","#C9A3B4", .7],
  [2,    "#8AA9E4","#FFC4A6","#FFB083",2.5, "#D9CFF2","#EDBBB0",1.7, "#6E9AD6","#F6CDBE", .15],
].map(([s, top, hor, sun, si, up, down, ai, deep, shallow, night]) => ({ s, top:new T.Color(top), hor:new T.Color(hor), sun:new T.Color(sun), si, up:new T.Color(up), down:new T.Color(down), ai, deep:new T.Color(deep), shallow:new T.Color(shallow), night }));
function lightAt(s) {
  s = ((s % 2) + 2) % 2; let i = 0; while (i < LIGHT.length - 2 && LIGHT[i + 1].s <= s) i++;
  const a = LIGHT[i], b = LIGHT[i + 1], k = clamp((s - a.s) / (b.s - a.s)), mix = (n) => a[n].clone().lerp(b[n], k);
  return { top:mix("top"), hor:mix("hor"), sun:mix("sun"), up:mix("up"), down:mix("down"), deep:mix("deep"), shallow:mix("shallow"), si:lerp(a.si, b.si, k), ai:lerp(a.ai, b.ai, k), night:lerp(a.night, b.night, k) };
}
const sunAz = (p) => p < .8 ? -95 - 200 * (p / .8) : p < .92 ? -295 - 60 * smooth(.8, .92, p) : -355 - 3 * (p - .92) / .1;
function sunDir(s) {
  const day = s <= 1.03 || s > 1.97, p = day ? (s > 1.5 ? s - 2 : s) : clamp((s - 1.03) / .94);
  const el = Math.sin(Math.PI * clamp(p, -.03, 1.03)) * (day ? 58 : 46) * Math.PI / 180, az = (day ? sunAz(p) : -16 + 26 * p) * Math.PI / 180;
  return { v:new T.Vector3(Math.sin(az) * Math.cos(el), Math.sin(el), -Math.cos(az) * Math.cos(el)), day };
}

/* the land */
const reach = (n) => 8.3 + Math.min(7, Math.sqrt(n) * .5);
const wob = (th) => 1 + .07 * Math.sin(2 * th + .6) + .05 * Math.sin(3 * th + 2) + .03 * Math.sin(5 * th);
const HILLS = [[-4.2, -3.8, 2.6, 3.4], [3.6, -4.6, 1.5, 3], [6.2, -1.6, .5, 2]];
function ground(x, z, R) {
  const t = Math.hypot(x, z) / (R * wob(Math.atan2(z, x))), edge = 1 - smooth(.78, 1.08, t);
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
const ROOM = { tree:.95, house:1.55, garden:1.35, lamp:.75, cairn:.8, pavilion:1.6, mill:1.5, sheep:.75, kite:1.9 };
function layout(things) {
  const spots = Array.from({ length:640 }, (_, i) => { const r = Math.sqrt((i + .5) / 640) * 15, a = i * 2.39996; return [Math.cos(a) * r, Math.sin(a) * r]; });
  const taken = [[-1.6, 1.3, 1.6], [6.7, -1.7, 1.2], [-3.6, .1, .8], [-6.1, -3.2, .9], [-5.2, -5, .8], [-1.4, -5.8, .8], [4.6, -5.4, .9], [2.6, -5.9, .7]], out = new Map(); let boats = 0;
  things.forEach((it, i) => {
    const kind = it.kind || KIND[it.cat] || "tree", h = hash(it.id), R = reach(i);
    if (kind === "boat" || kind === "paperboat") {
      const a = 1.05 + boats * 2.39996 * .62, r = R * 1.28 + (boats % 4) * 1.5 + (h % 10) * .06; boats++;
      out.set(it.id, { x:Math.cos(a) * r, z:Math.sin(a) * r * .92, kind, ry:(h % 628) / 100 }); return;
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
export const grown = (days) => 1 - Math.exp(-Math.max(0, days) / 16);

const VIEWS = { // how the camera frames the place: island centre on screen (0 top, 1 bottom), closeness, tilt
  now:{ y:.36, near:1, tilt:15 }, full:{ y:.55, near:.94, tilt:13 }, explore:{ y:.5, near:1.02, tilt:20 }, plant:{ y:.62, near:2.3, tilt:15 }, low:{ y:.52, near:1, tilt:10 }, high:{ y:.27, near:.94, tilt:13 }, light:{ y:.6, near:1.5, tilt:7 },
};

export default {
  id:"world", title:"Your place", about:"One island made of the good things you did, in your city's real light and weather. Drag to look around, tap a thing to remember it.",
  states:(() => {
    const cats = ["outside","social","calm","create","move","learn","practical","rest","focus","culture"], mk = (n, age) => Array.from({ length:n }, (_, i) => ({ id:"lab" + i, cat:cats[(i * 7 + (i >> 2)) % 10], t:"A good thing", days:age - i * age / n }));
    return { "First day":{ things:mk(1, 0), sky:{ s:.2, month:5 }, view:"explore" }, "A season in, noon":{ things:mk(26, 70), sky:{ s:.5, month:6 }, view:"explore" }, "Golden hour":{ things:mk(40, 120), sky:{ s:.94, month:9 }, view:"explore" },
      "Night":{ things:mk(40, 120), sky:{ s:1.45, month:7 }, view:"explore" }, "Rain":{ things:mk(26, 70), sky:{ s:.6, month:3, wet:true, cloud:1 }, view:"explore" }, "Snow":{ things:mk(26, 70), sky:{ s:.3, month:0, snow:true, cloud:.8 }, view:"explore" }, "A year of good things":{ things:mk(160, 365), sky:{ s:.75, month:4 }, view:"explore" } };
  })(),
  create(env, opts) {
    const st = { things:opts.things || [], sky:{ s:.4, month:5, ...opts.sky }, view:opts.view || "now", yaw:0, spin:0, clock:null, focus:null, beam:null, dim:0 };
    const canvas = env.el("canvas", "place-canvas"); canvas.setAttribute("aria-hidden", "true"); env.host.append(canvas);
    const gl = new T.WebGLRenderer({ canvas, antialias:true, alpha:false, powerPreference:"low-power" });
    gl.outputColorSpace = T.SRGBColorSpace; gl.shadowMap.enabled = true; gl.shadowMap.type = T.PCFSoftShadowMap; gl.shadowMap.autoUpdate = false;
    const scene = new T.Scene(), cam = new T.PerspectiveCamera(36, 1, 1, 400), root = new T.Group(); scene.add(root);
    const hemi = new T.HemisphereLight("#fff", "#fff", 1), sun = new T.DirectionalLight("#fff", 3), fill = new T.DirectionalLight("#fff", .5); fill.position.set(-8, 9, 20); scene.add(hemi, sun, sun.target, fill);
    sun.castShadow = true; sun.shadow.mapSize.set(1024, 1024); Object.assign(sun.shadow.camera, { left:-14, right:14, top:14, bottom:-14, near:1, far:80 }); sun.shadow.bias = -.0012; sun.shadow.normalBias = .035;
    const wind = { value:0 };
    const clay = new T.MeshLambertMaterial({ vertexColors:true });
    clay.onBeforeCompile = (s) => {
      s.uniforms.uWind = wind;
      s.vertexShader = "attribute float sway; uniform float uWind;\n" + s.vertexShader.replace("#include <begin_vertex>", "#include <begin_vertex>\n float sw = sin(uWind * 1.3 + position.x * .7 + position.z * .5) * .05 * sway; transformed.x += sw; transformed.z += sw * .5;");
    };
    const glow = new T.MeshBasicMaterial({ color:"#CBE8F6" }), junk = new Set();
    const mesh = (c, mat = clay, shadow = true) => { const m = new T.Mesh(c.build ? c.build() : c, mat); m.castShadow = shadow; m.receiveShadow = shadow; junk.add(m.geometry); return m; };

    /* sky and sea */
    const skyU = { top:{ value:new T.Color() }, hor:{ value:new T.Color() }, sunC:{ value:new T.Color() }, dir:{ value:new T.Vector3() }, night:{ value:0 }, day:{ value:1 }, line:{ value:-.1 }, t:{ value:0 }, veil:{ value:0 } };
    const dome = new T.Mesh(new T.SphereGeometry(180, 24, 16), new T.ShaderMaterial({ side:T.BackSide, depthWrite:false, uniforms:skyU,
      vertexShader:"varying vec3 d; void main(){ d = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }",
      fragmentShader:`varying vec3 d; uniform vec3 top, hor, sunC, dir; uniform float night, day, line, t, veil;
        float h(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
        void main(){ vec3 n = normalize(d); float y = clamp((n.y - line) / .5, 0., 1.);
          vec3 c = mix(hor, top, pow(y, .62));
          float a = max(dot(n, normalize(dir)), 0.);
          c += sunC * (pow(a, 14.) * .22 + pow(a, 90.) * .3) * day * (1. - veil);
          float disc = smoothstep(.99885, .99915, a); c = mix(c, mix(vec3(.93, .95, 1.), min(sunC * 1.25 + .12, vec3(1.)), day), disc * (1. - veil * .85));
          c += vec3(.55, .62, .95) * pow(a, 60.) * .28 * (1. - day) * night;
          vec2 g = vec2(atan(n.x, -n.z) * 46., n.y * 60.), id = floor(g), f = fract(g) - .5; float r = h(id);
          float star = step(.86, r) * smoothstep(.13 * r, .0, length(f - (vec2(h(id + 3.), h(id + 7.)) - .5) * .6)) * (.65 + .35 * sin(t * (1. + r) + r * 40.));
          c += star * night * night * smoothstep(line + .02, line + .14, n.y) * (1. - veil);
          gl_FragColor = vec4(c, 1.);
#include <colorspace_fragment>
        }` }));
    dome.renderOrder = -10; scene.add(dome);
    const seaU = { deep:{ value:new T.Color() }, shallow:{ value:new T.Color() }, hor:skyU.hor, sunC:skyU.sunC, dir:{ value:new T.Vector3(0, 1, 0) }, night:skyU.night, t:skyU.t, R:{ value:9 }, shine:{ value:1 } };
    const sea = new T.Mesh(new T.CircleGeometry(74, 72).rotateX(-Math.PI / 2), new T.ShaderMaterial({ uniforms:seaU,
      vertexShader:"varying vec3 w; void main(){ vec4 p = modelMatrix * vec4(position, 1.); w = p.xyz; gl_Position = projectionMatrix * viewMatrix * p; }",
      fragmentShader:`varying vec3 w; uniform vec3 deep, shallow, hor, sunC, dir; uniform float t, R, night, shine;
        float hs(vec2 p){ return fract(sin(dot(p, vec2(41.3, 289.1))) * 43758.5453); }
        float ns(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(hs(i), hs(i + vec2(1., 0.)), f.x), mix(hs(i + vec2(0., 1.)), hs(i + vec2(1., 1.)), f.x), f.y); }
        float fbm(vec2 p){ return ns(p) * .6 + ns(p * 2.3 + 7.) * .3 + ns(p * 4.9 + 3.) * .1; }
        float edge(float a){ return 1. + .07 * sin(2. * a + .6) + .05 * sin(3. * a + 2.) + .03 * sin(5. * a); }
        void main(){ float r = length(w.xz), a = atan(w.z, w.x), q = r / (R * edge(a));
          float wob = sin(w.x * 1.7 + t * .7) * .5 + sin(w.z * 2.3 - t * .9 + w.x * .6) * .5;
          vec3 c = mix(shallow, deep, smoothstep(.96, 1.62, q + wob * .012));
          float line = q - .985 - sin(t * .55) * .012 + wob * .006;
          c = mix(c, vec3(1.), (1. - smoothstep(.0, .022, abs(line))) * mix(.85, .3, night));
          c = mix(c, vec3(1.), (1. - smoothstep(.0, .012, abs(q - 1.1 - fract(t * .06) * .16 + wob * .008))) * (1. - fract(t * .06)) * mix(.45, .14, night));
          vec2 e = vec2(.09, 0.), P = w.xz * vec2(.55, 1.5) + vec2(t * .12, t * .3); float n0 = fbm(P);
          vec3 n = normalize(vec3((n0 - fbm(P + e.xy)) * .8, 1., (n0 - fbm(P + e.yx)) * 1.5));
          vec3 v = normalize(cameraPosition - w); float s = pow(max(dot(reflect(-normalize(dir), n), v), 0.), 70.);
          c += sunC * s * shine; c = mix(c, hor, smoothstep(34., 73., r)); c += (n0 - .5) * .05 * (1. - smoothstep(20., 60., r));
          gl_FragColor = vec4(c, 1.);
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
    let land = null, movers = [], spots = new Map(), R = 9, fresh = null;
    const still = new T.Group(); root.add(still);
    function clear(g) { g.traverse(o => { if (o.geometry) { o.geometry.dispose(); junk.delete(o.geometry); } if (o.material?.map && o.material !== halo) { o.material.map.dispose(); o.material.dispose(); } }); g.clear(); }
    function terrain(season, snow) {
      const rings = 44, seg = 96, p = [], c = [], n = [], idx = [], G = { winter:["#B9CFB4","#A7C2AB"], spring:["#C4E0A8","#ACD29C"], summer:["#BADB9B","#A2CC90"], autumn:["#DDD39A","#C9C48C"] }[season].map(x => new T.Color(x));
      const sand = new T.Color("#F9E2C6"), wet = new T.Color("#E2C3A8"), way = new T.Color("#FBEBDA"), white = new T.Color("#FBFCFF"), q = new T.Color();
      for (let i = 0; i <= rings; i++) for (let j = 0; j < seg; j++) {
        const a = j / seg * Math.PI * 2, r = i / rings * R * 1.16 * wob(a), x = Math.cos(a) * r, z = Math.sin(a) * r, h = ground(x, z, R), e = .12;
        p.push(x, h, z); const nx = ground(x - e, z, R) - ground(x + e, z, R), nz = ground(x, z - e, R) - ground(x, z + e, R), l = Math.hypot(nx, 2 * e, nz); n.push(nx / l, 2 * e / l, nz / l);
        const m = .5 + .5 * Math.sin(x * .9 + Math.sin(z * 1.1) * 1.4); q.copy(G[0]).lerp(G[1], m);
        if (snow) q.lerp(white, .86);
        q.lerp(way, 1 - smooth(.3, .5, pathDist(x, z))); q.lerp(sand, 1 - smooth(.26, .4, h)); q.lerp(wet, 1 - smooth(-.06, .1, h)); c.push(q.r, q.g, q.b);
      }
      for (let i = 0; i < rings; i++) for (let j = 0; j < seg; j++) { const a = i * seg + j, b = i * seg + (j + 1) % seg, d = a + seg, e = b + seg; idx.push(a, b, d, b, e, d); }
      const g = new T.BufferGeometry(); g.setAttribute("position", new T.Float32BufferAttribute(p, 3)); g.setAttribute("normal", new T.Float32BufferAttribute(n, 3)); g.setAttribute("color", new T.Float32BufferAttribute(c, 3)); g.setAttribute("sway", new T.Float32BufferAttribute(new Float32Array(p.length / 3), 1)); g.setIndex(idx);
      return g;
    }
    function putMover(it, sp, g) {
      const grp = new T.Group(), r = rng(hash(it.id)); let tick = null;
      const paint = (geo, color) => { const m = new T.Mesh(geo, new T.MeshLambertMaterial({ color, side:T.DoubleSide, emissive:color, emissiveIntensity:.18 })); if (it.art) { const img = new Image(); img.onload = () => { const tx = new T.CanvasTexture(img); tx.colorSpace = T.SRGBColorSpace; m.material.map = tx; m.material.color.set("#fff"); m.material.emissive.set("#000"); m.material.needsUpdate = true; kick(); }; img.src = it.art; } m.castShadow = true; return m; };
      if (sp.kind === "boat") {
        const b = MOVERS.boat(g), k = .8 + g * .35, big = it.art ? 1.25 : 1; grp.add(mesh(b.still));
        const sail = paint(cloth([[0, .68, -.95 * big], [0, .68, .02], [0, 2.1 * big, .02], [0, 2.1 * big, -.3 * big]].map(([x, y, z]) => [z, y, x])), it.art ? "#fff" : [CREAM, "#FFE1DB", "#FFF1B8"][hash(it.id) % 3]); sail.rotation.y = -Math.PI / 2 + .35; grp.add(sail);
        const jib = paint(cloth([[.12, .68, 0], [.85, .55, 0], [.12, 1.9, 0]]), [CORAL, SUN, SKY][hash(it.id) % 3]); jib.rotation.y = -Math.PI / 2; grp.add(jib);
        grp.scale.setScalar(k); grp.position.set(sp.x, 0, sp.z); grp.rotation.y = sp.ry; const ph = r() * 6;
        tick = (t) => { grp.position.y = -.04 + Math.sin(t * .9 + ph) * .05; grp.rotation.z = Math.sin(t * .8 + ph) * .05; grp.rotation.x = Math.sin(t * .6 + ph) * .03; };
      } else if (sp.kind === "mill") {
        const m = MOVERS.mill(g), y = ground(sp.x, sp.z, R); grp.add(mesh(m.still)); const bl = mesh(m.blades); bl.position.set(...m.hub); grp.add(bl); grp.position.set(sp.x, y - .05, sp.z); grp.rotation.y = (sp.ry % 1) - .5; const v = .5 + r() * .5;
        tick = (t, dt) => { bl.rotation.z -= dt * v; };
      } else if (sp.kind === "sheep") {
        const m = MOVERS.sheep(g), y = ground(sp.x, sp.z, R); grp.add(mesh(m.still)); grp.position.set(sp.x, y, sp.z); grp.rotation.y = sp.ry; const ph = r() * 20;
        tick = (t) => { const c = (t + ph) % 11, hop = c < .5 && st.night < .6 ? Math.sin(c / .5 * Math.PI) : 0; grp.position.y = y + hop * .35; grp.rotation.z = hop * .12 - (st.night > .6 ? 0 : Math.max(0, Math.sin((t + ph) * .5)) * .1); };
      } else if (sp.kind === "kite") {
        const y = ground(sp.x, sp.z, R), hgt = 3.4 + (hash(it.id) % 20) * .09 + g, col = [CORAL, SUN, "#3E8FD0"][(movers.length + hash(it.id) % 2) % 3], k = .74 + g * .2;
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
      const put = (kind, x, z, ry, g, id, k = 1) => { const y = ground(x, z, R) - .04, r = rng(hash(id)), n0 = l.p.length; c.at(x, y, z, ry, k); l.at(x, y, z, ry, k); BUILD[kind](c, l, g, r, ctx); for (let i = n0; i < l.p.length; i += 108) lights.push(l.p[i], l.p[i + 1], l.p[i + 2]); };
      put("home", -1.6, 1.3, .12, 1, "home"); put("lighthouse", 6.7, -1.7, -.5, 1, "lh"); beam.position.y = ground(6.7, -1.7, R) + 3.38;
      { const a = Math.atan2(6.6, -2.6), r = R * wob(a) * .93; c.at(Math.cos(a) * r, -.1, Math.sin(a) * r, -.36); BUILD.jetty(c); }
      [[-3.6, .1, .5], [-6.1, -3.2, .8], [-5.2, -5, .55], [-1.4, -5.8, .7], [4.6, -5.4, .85], [2.6, -5.9, .4]].forEach(([x, z, g], i) => put("tree", x, z, i, g, "wild" + i + (i === 2 ? "a" : "")));
      { const q = rng(11); for (let i = 0; i < 46; i++) { const a = q() * 6.283, r = Math.sqrt(q()) * R * .8 * wob(a), x = Math.cos(a) * r, z = Math.sin(a) * r; if (pathDist(x, z) < .55 || ground(x, z, R) < .36) continue; c.at(x, ground(x, z, R), z, q() * 6, .7 + q() * .5);
        if (i % 3) c.add(cone(.05, .3, 4), "#7DB57E", { x:-.06, y:.1, rz:.3, sway:1 }).add(cone(.05, .38, 4), "#8CC48A", { y:.14, sway:1 }).add(cone(.05, .28, 4), "#7DB57E", { x:.07, y:.1, rz:-.3, sway:1 });
        else c.add(ball(.075, 1), [CREAM, SUN, "#FFB3A6"][i % 9 / 3], { y:.16, sy:.6 }).add(cyl(.012, .012, .16, 4), "#7DB57E", { y:.07 }); } } [[.9, 0], [2.2, 1], [3.9, 2], [5.4, 3], [-1.1, 4]].forEach(([a, i]) => { const r = R * wob(a) * 1.02; put("rock", Math.cos(a) * r, Math.sin(a) * r, i, 1, "rock" + i, .8); });
      let nm = 0;
      for (const it of st.things) {
        const sp = spots.get(it.id), g = grown(it.days ?? 0); if (fresh && fresh.id === it.id) continue;
        if (BUILD[sp.kind]) put(sp.kind, sp.x, sp.z, sp.ry, g, it.id); else if (nm++ < 44) { const m = putMover(it, sp, g); still.add(m.grp); movers.push(m); }
      }
      still.add(mesh(c)); if (!l.empty) { const m = mesh(l, glow, false); still.add(m); }
      const pg = new T.BufferGeometry(); pg.setAttribute("position", new T.Float32BufferAttribute(lights, 3)); const pts = new T.Points(pg, halo); still.add(pts);
      if (fresh) setFresh(fresh.id);
      gl.shadowMap.needsUpdate = true;
    }
    function single(it) {
      const sp = spots.get(it.id), g = grown(it.days ?? 0), grp = new T.Group();
      if (BUILD[sp.kind]) { const c = new Clay(), l = new Clay(); BUILD[sp.kind](c, l, g, rng(hash(it.id)), { season:seasonOf(st.sky.month ?? 5), snow:!!st.sky.snow }); grp.add(mesh(c)); if (!l.empty) grp.add(mesh(l, glow, false)); grp.position.set(sp.x, ground(sp.x, sp.z, R) - .04, sp.z); grp.rotation.y = sp.ry; return { grp, tick:null }; }
      return putMover(it, sp, g);
    }
    function setFresh(id) { const it = st.things.find(x => x.id === id); if (!it) return; const m = single(it); fresh = { id, ...m, y:m.grp.position.y, k:m.grp.scale.x }; still.add(m.grp); }

    /* ---------------------------------------------------------- light and weather */
    function applySky() {
      const s = st.clock != null ? st.clock : st.sky.s, L = lightAt(s), D = sunDir(((s % 2) + 2) % 2), grey = clamp((st.sky.cloud || 0) * .75 + (st.sky.fog ? .5 : 0)), mist = new T.Color("#C9CEDC").multiplyScalar(lerp(1, .22, L.night));
      st.night = L.night; const soft = (c, k = 1) => c.lerp(mist, grey * .62 * k);
      const dk = 1 - st.dim * .93;
      skyU.top.value.copy(soft(L.top)).multiplyScalar(dk); skyU.hor.value.copy(soft(L.hor)).multiplyScalar(dk); skyU.sunC.value.copy(L.sun).multiplyScalar(dk); st.sun = D.v; seaU.dir.value.copy(D.v); seaU.dir.value.y = Math.max(.02, D.v.y); skyU.night.value = L.night; skyU.day.value = D.day ? 1 : 0; skyU.veil.value = grey;
      seaU.deep.value.copy(soft(L.deep, .8)).multiplyScalar(dk); seaU.shallow.value.copy(soft(L.shallow, .5)).multiplyScalar(dk); seaU.shine.value = (1 - grey) * (D.day ? .9 : .5) * dk;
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
      const v = VIEWS[name] || VIEWS.now; st.view = name; Object.assign(goal, { x:.5, ry:name === "explore" ? C.ry : 0 }, v, { fx:0, fz:0, fy:0 });
      if (focus && spots.get(focus)) { const s = spots.get(focus); goal.fx = s.x; goal.fz = s.z; goal.fy = (s.kind === "kite" ? 3 : 0) + (BUILD[s.kind] || s.kind !== "boat" ? ground(s.x, s.z, R) : 0) - .3; if (name === "explore") { goal.near = 1.6; goal.y = .42; goal.fx *= .8; goal.fz *= .8; } }
      // walk around the island until the thing is on the near side, the short way round
      if (goal.fx || goal.fz) { const want = Math.atan2(goal.fx, goal.fz) * .92 - st.yaw; goal.ry = C.ry + ((want - C.ry + Math.PI) % (2 * Math.PI) + 2 * Math.PI) % (2 * Math.PI) - Math.PI; }
      if (name === "light") { goal.fx = 3.6; goal.fz = -.6; goal.fy = 2; }
      if (opts.frame) Object.assign(goal, opts.frame);
      if (env.reduced || !ms) { Object.assign(C, goal, { yaw:C.yaw }); move = null; place(); return; }
      move = { from:{ ...C }, t:0, len:ms / 1000 };
    }
    function place() {
      const asp = W / H, wide = clamp((asp - .62) / .9), hf = Math.atan(Math.tan(18 * Math.PI / 180) * asp), fit = Math.max((R * 1.12) / Math.tan(hf), lerp(46, 50, wide)), d = fit / C.near;
      const tilt = C.tilt * Math.PI / 180, yaw = st.yaw + C.yaw + C.ry, tx = C.fx, tz = C.fz, ty = 1 + C.fy;
      cam.aspect = asp; cam.position.set(tx + Math.sin(yaw) * Math.cos(tilt) * d, ty + Math.sin(tilt) * d, tz + Math.cos(yaw) * Math.cos(tilt) * d); cam.lookAt(tx, ty, tz);
      cam.setViewOffset(W, H, (.5 - C.x) * W, (.5 - C.y) * H, W, H); cam.updateProjectionMatrix(); cam.updateMatrixWorld();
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
    function mark(id) { const s = id && spots.get(id); halo2.visible = !!s; if (s) halo2.position.set(s.x, s.kind === "boat" || s.kind === "paperboat" ? .06 : ground(s.x, s.z, R) + .1, s.z); }
    const puff = new T.Group(); for (let i = 0; i < 14; i++) puff.add(mesh(new Clay().add(ball(.17, 1), ["#FFFFFF", SUN, "#FFE1DB"][i % 3]), clay, false)); puff.visible = false; scene.add(puff);

    /* ---------------------------------------------------------- touch: drag to look around, tap to remember */
    let drag = null;
    const inPlace = (e) => e.target.closest?.("[data-place]") && !e.target.closest("button, a, input");
    env.on(document, "pointerdown", (e) => { if (!inPlace(e) || drag) return; drag = { id:e.pointerId, x:e.clientX, y:e.clientY, x0:e.clientX, y0:e.clientY, t:performance.now(), v:0 }; st.spin = 0; });
    env.on(document, "pointermove", (e) => { if (!drag || e.pointerId !== drag.id) return; const dx = e.clientX - drag.x, now = performance.now(); drag.v = lerp(drag.v, -dx / Math.max(W, 390) * 3.4 / Math.max(.008, (now - drag.t) / 1000), .5); drag.t = now; drag.x = e.clientX; st.yaw -= dx / Math.max(W, 390) * 3.4; if (st.view !== "explore") st.yaw = clamp(st.yaw, -.9, .9); if (env.reduced) kick(); });
    const drop = (e) => {
      if (!drag || e.pointerId !== drag.id) return; const d = drag; drag = null; const far = Math.hypot(e.clientX - d.x0, e.clientY - d.y0);
      if (e.type === "pointerup" && far < 8) return pickAt(e.clientX, e.clientY);
      if (!env.reduced && performance.now() - d.t < 60) st.spin = clamp(d.v, -3, 3);
    };
    env.on(document, "pointerup", drop); env.on(document, "pointercancel", drop);
    const screen = (id) => { const s = spots.get(id); if (!s) return null; const up = s.kind === "kite" ? 4 : s.kind === "house" || s.kind === "tree" ? 1.3 : .7, v = new T.Vector3(s.x, (s.kind === "boat" || s.kind === "paperboat" ? 0 : ground(s.x, s.z, R)) + up, s.z), far = v.distanceTo(cam.position); v.project(cam); const b = env.host.getBoundingClientRect(); return { x:b.left + (v.x + 1) / 2 * b.width, y:b.top + (1 - v.y) / 2 * b.height, far }; };
    function pickAt(x, y) {
      let best = null, top = 38; for (const it of st.things) { const p = screen(it.id), d = Math.hypot(p.x - x, p.y - y) + p.far * .02; if (d < top) { top = d; best = it; } }
      env.emit("pick", { thing:best?.id || null, view:st.view });
    }

    /* ---------------------------------------------------------- life */
    let ro = 0;
    function resize() { const s = env.size(); W = s.w; H = s.h; gl.setPixelRatio(Math.min(devicePixelRatio || 1, W > 900 ? 1.5 : 2)); gl.setSize(W, H, false); kick(); }
    rebuild(); applySky(); aim(st.view, 0);
    env.onResize(() => { cancelAnimationFrame(ro); ro = requestAnimationFrame(resize); });
    const live = () => { if (!env.reduced) env.loop(frame, 30); };
    return {
      start() { resize(); live(); env.emit("ready", {}); },
      resume() { kick(); },
      update(o) { let build = false; if (o.things && (o.things.length !== st.things.length || JSON.stringify(o.things) !== JSON.stringify(st.things))) { st.things = o.things; build = true; } if (o.sky) { const was = st.sky; st.sky = { ...o.sky }; if (seasonOf(was.month ?? 5) !== seasonOf(o.sky.month ?? 5) || !!was.snow !== !!o.sky.snow) build = true; } if (build) { fresh = null; rebuild(); } applySky(); if (o.view && o.view !== st.view) aim(o.view); if (env.reduced || build) kick(); },
      /* put the island into the gap a screen leaves for it: y is its middle (0 to 1 of the height), room is the gap in pixels */
      fit(y, room, x = .5, across = W) { VIEWS.now.y = clamp(y, .15, .7); VIEWS.now.x = x; const need = room / H, base = .3 * Math.min(1, W / H / .46); VIEWS.now.near = W > 900 ? clamp(across / W * 1.75, .7, 1.2) : clamp(need / base, .62, 1.06); if (st.view === "now") { Object.assign(goal, VIEWS.now); if (!move) Object.assign(C, goal, { yaw:C.yaw }); kick(); } },
      view:(name, ms, focus) => { aim(name, ms, focus); if (env.reduced) kick(); },
      /* the timer: moves the light to any moment of the day, null returns to the real one */
      clock(s) { st.clock = s; applySky(); if (env.reduced) kick(); },
      dim(v) { st.dim = clamp(v); applySky(); if (env.reduced) kick(); },
      /* the lighthouse breathes: strength 0 to 1, and where the beam points */
      breathe(fn) { st.beam = fn ? (dt, t) => { const b = fn(t); beamMat.opacity = b.on * .62; beam.rotation.y = b.turn; } : null; },
      plant(it, done, onLand) {
        if (!st.things.some(x => x.id === it.id)) st.things = [...st.things, it];
        fresh = { id:it.id }; rebuild();
        if (env.reduced) { aim("plant", 0, it.id); kick(); onLand?.(); done?.(); return; }
        fresh.grp.position.y = fresh.y + 7; aim("plant", 1250, it.id); fresh.anim = { t:-.75, from:fresh.y + 7, done, onLand };
      },
      settle() { const id = fresh?.id; fresh = null; rebuild(); mark(id); kick(); },
      mark:(id) => { mark(id); kick(); },
      only(ids) { const all = st.all || (st.all = st.things); st.things = ids ? all.filter(x => ids.includes(x.id)) : all; if (!ids) st.all = null; fresh = null; rebuild(); },
      screen, get things() { return st.things; }, get info() { return { calls:gl.info.render.calls, triangles:gl.info.render.triangles }; },
      poster(w = 240) { kick(); const c = document.createElement("canvas"); c.width = w; c.height = Math.round(w * H / W); c.getContext("2d").drawImage(canvas, 0, 0, c.width, c.height); return c.toDataURL("image/webp", .6); },
      destroy() { clear(still); junk.forEach(g => g.dispose()); scene.traverse(o => { o.geometry?.dispose(); o.material?.dispose?.(); }); gl.dispose(); gl.forceContextLoss(); },
    };
  },
};
