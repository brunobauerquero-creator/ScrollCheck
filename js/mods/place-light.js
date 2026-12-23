/* The light every 3D scene stands in: colours through a whole day, the sun's way, the sky, and the clay everything is made of. */
import * as T from "../../vendor/three.js";

export const lerp = (a, b, k) => a + (b - a) * k, clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
export const smooth = (a, b, v) => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t); };
export const outBack = (t) => 1 + 2.2 * (t - 1) ** 3 + 1.2 * (t - 1) ** 2, inOut = (t) => t < .5 ? 4 * t ** 3 : 1 - (-2 * t + 2) ** 3 / 2, out = (t) => 1 - (1 - t) ** 4;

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
export function lightAt(s) {
  s = ((s % 2) + 2) % 2; let i = 0; while (i < LIGHT.length - 2 && LIGHT[i + 1].s <= s) i++;
  const a = LIGHT[i], b = LIGHT[i + 1], k = clamp((s - a.s) / (b.s - a.s)), mix = (n) => a[n].clone().lerp(b[n], k);
  return { top:mix("top"), hor:mix("hor"), sun:mix("sun"), up:mix("up"), down:mix("down"), deep:mix("deep"), shallow:mix("shallow"), si:lerp(a.si, b.si, k), ai:lerp(a.ai, b.ai, k), night:lerp(a.night, b.night, k) };
}
const sunAz = (p) => p < .8 ? -95 - 200 * (p / .8) : p < .92 ? -295 - 60 * smooth(.8, .92, p) : -355 - 3 * (p - .92) / .1;
export function sunDir(s) {
  const day = s <= 1.03 || s > 1.97, p = day ? (s > 1.5 ? s - 2 : s) : clamp((s - 1.03) / .94);
  const el = Math.sin(Math.PI * clamp(p, -.03, 1.03)) * (day ? 58 : 46) * Math.PI / 180, az = (day ? sunAz(p) : -16 + 26 * p) * Math.PI / 180;
  return { v:new T.Vector3(Math.sin(az) * Math.cos(el), Math.sin(el), -Math.cos(az) * Math.cos(el)), day };
}

export function skyDome() {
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
  return { uniforms:skyU, dome };
}
export function clayMaterial(wind) {
    const clay = new T.MeshLambertMaterial({ vertexColors:true });
    clay.userData.wet = { value:-9 }; clay.userData.damp = { value:0 };   // sand below this height is dark from the last wave
    clay.onBeforeCompile = (s) => {
      s.uniforms.uWind = wind; s.uniforms.uWet = clay.userData.wet; s.uniforms.uDamp = clay.userData.damp;
      s.fragmentShader = "varying float vH; uniform float uWet, uDamp;\n" + s.fragmentShader.replace("#include <color_fragment>", "#include <color_fragment>\n diffuseColor.rgb *= mix(vec3(1.), vec3(.76, .74, .8), (1. - smoothstep(uWet - .05, uWet + .03, vH)) * uDamp);");
      s.vertexShader = "attribute float sway; uniform float uWind; varying float vH;\n" + s.vertexShader.replace("#include <begin_vertex>", "#include <begin_vertex>\n vH = (modelMatrix * vec4(position, 1.)).y; float sw = sin(uWind * 1.3 + position.x * .7 + position.z * .5) * .05 * sway; transformed.x += sw; transformed.z += sw * .5;");
    };
    return clay;
}
export const can3D = () => { try { const c = document.createElement("canvas").getContext("webgl2"); c?.getExtension("WEBGL_lose_context")?.loseContext(); return !!c; } catch { return false; } };
