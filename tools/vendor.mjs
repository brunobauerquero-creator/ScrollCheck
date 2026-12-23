/* Rebuilds the shipped library file and fonts from node_modules: npm run vendor
   Only the parts of three.js the app uses end up in vendor/three.js. */
import { build } from "esbuild";
import { copyFileSync, readFileSync, writeFileSync } from "node:fs";
const NAMES = ["AdditiveBlending","AmbientLight","BackSide","BoxGeometry","BufferAttribute","BufferGeometry","CanvasTexture","CapsuleGeometry","CircleGeometry","Color","ConeGeometry","CylinderGeometry","DirectionalLight",
  "DoubleSide","Euler","Float32BufferAttribute","Fog","Group","HemisphereLight","IcosahedronGeometry","LatheGeometry","LineSegments","LineBasicMaterial","Matrix4","Mesh","MeshBasicMaterial","MeshLambertMaterial",
  "PCFSoftShadowMap","PCFShadowMap","PerspectiveCamera","PlaneGeometry","Points","PointsMaterial","Quaternion","Scene","ShaderMaterial","SphereGeometry","Sprite","SpriteMaterial","SRGBColorSpace","TorusGeometry","Vector2","Vector3","WebGLRenderer"];
const version = JSON.parse(readFileSync("node_modules/three/package.json", "utf8")).version;
await build({ stdin:{ contents:`export { ${NAMES.join(",")} } from "three";`, resolveDir:process.cwd() }, bundle:true, minify:true, format:"esm", target:"es2020", outfile:"vendor/three.js", legalComments:"none",
  banner:{ js:`/* three.js ${version}, MIT License, Copyright 2010-2026 three.js authors. Built by tools/vendor.mjs with only the parts ScrollWell uses. */` } });
copyFileSync("node_modules/three/LICENSE", "vendor/three.LICENSE.txt");
for (const f of ["fredoka", "nunito"]) {
  for (const s of ["latin", "latin-ext"]) copyFileSync(`node_modules/@fontsource-variable/${f}/files/${f}-${s}-wght-normal.woff2`, `fonts/${f}-${s}.woff2`);
  copyFileSync(`node_modules/@fontsource-variable/${f}/LICENSE`, `fonts/${f}.LICENSE.txt`);
}
const EXT = "U+0100-02BA,U+02BD-02C5,U+02C7-02CC,U+02CE-02D7,U+02DD-02FF,U+0304,U+0308,U+0329,U+1D00-1DBF,U+1E00-1E9F,U+1EF2-1EFF,U+2020,U+20A0-20AB,U+20AD-20C0,U+2113,U+2C60-2C7F,U+A720-A7FF";
const LAT = "U+0000-00FF,U+0131,U+0152-0153,U+02BB-02BC,U+02C6,U+02DA,U+02DC,U+0304,U+0308,U+0329,U+2000-206F,U+20AC,U+2122,U+2191,U+2193,U+2212,U+2215,U+FEFF,U+FFFD";
const face = (name, file, w, r) => `@font-face{font-family:"${name}";font-style:normal;font-weight:${w};font-display:swap;src:url(${file}) format("woff2");unicode-range:${r}}`;
writeFileSync("fonts/fonts.css", `/* Fredoka and Nunito, SIL Open Font License. Shipped with the app, so nothing is requested from anyone else. */\n` + [
  face("Fredoka", "fredoka-latin-ext.woff2", "300 700", EXT), face("Fredoka", "fredoka-latin.woff2", "300 700", LAT),
  face("Nunito", "nunito-latin-ext.woff2", "200 1000", EXT), face("Nunito", "nunito-latin.woff2", "200 1000", LAT)].join("\n") + "\n");
