/* The small person in 3D: rounded parts between joints. The poses are the same flat angles the drawn figure uses;
   here they get depth, so arms and legs pass in front of and behind the body. */
import { BoxGeometry, CapsuleGeometry, Group, Mesh, MeshLambertMaterial, SphereGeometry, TorusGeometry, Vector3 } from "../../vendor/three.js";
const rad = Math.PI / 180, UP = new Vector3(0, 1, 0), SCALE = .0082;
export function makeFigure({ mat = true } = {}) {
  const root = new Group(), body = new Group(), junk = [], M = {}; root.scale.setScalar(SCALE); root.add(body);
  for (const [k, c] of Object.entries({ skin:"#66C7F4", shirt:"#FF6F59", legs:"#2A3560", shoes:"#FEC601", hair:"#1F2A44", rug:"#FFE1DB", stripe:"#FF9C8B" })) junk.push(M[k] = new MeshLambertMaterial({ color:c }));
  const part = (g, m) => { const q = new Mesh(g, M[m]); q.castShadow = q.receiveShadow = true; junk.push(g); body.add(q); return q; }, limb = (r, l, m) => part(new CapsuleGeometry(r, l, 6, 14), m);
  const arms = [0, 1].map(() => [limb(6.6, 33, "skin"), limb(6, 31, "skin")]), sleeves = [0, 1].map(() => limb(8.4, 12, "shirt")), hands = [0, 1].map(() => part(new SphereGeometry(7.4, 12, 10), "skin"));
  const legs = [0, 1].map(() => [limb(9.4, 44, "legs"), limb(8.2, 40, "legs")]), shoes = [0, 1].map(() => limb(8.700, 10, "shoes")), low = part(new CapsuleGeometry(16.5, 20, 8, 18), "shirt"), high = part(new CapsuleGeometry(18, 18, 8, 18), "shirt"), neck = limb(5.6, 12, "skin"), seat = part(new SphereGeometry(17.500, 18, 14), "legs");
  const head = new Group(); body.add(head); const inHead = (g, m, x, y, z) => { const q = part(g, m); head.add(q); q.position.set(x, y, z); return q; }; inHead(new SphereGeometry(20, 24, 18), "skin", 0, 0, 0); inHead(new SphereGeometry(20.900, 24, 12, 0, Math.PI * 2, 0, Math.PI * .43), "hair", 0, .8, -1.500).rotation.x = -.3; for (const s of [-1, 1]) { inHead(new SphereGeometry(2.6, 10, 8), "hair", s * 6.600, .5, 17.200); inHead(new SphereGeometry(4.4, 10, 8), "skin", s * 19.500, -1, 0); } const smile = inHead(new TorusGeometry(6, 1.250, 6, 14, Math.PI * .8), "hair", 0, -3.500, 18.100); smile.rotation.z = Math.PI * 1.1;
  if (mat) { const rug = new Mesh(new BoxGeometry(250, 3, 92), M.rug), line = new Mesh(new BoxGeometry(236, 3.400, 6), M.stripe); rug.position.y = 1.5; line.position.set(0, 1.5, 36); rug.receiveShadow = line.receiveShadow = true; junk.push(rug.geometry, line.geometry); root.add(rug, line); }
  const A = new Vector3(), B = new Vector3(), D = new Vector3(), span = (m, a, b) => { A.set(...a); B.set(...b); D.subVectors(B, A); m.position.copy(A).addScaledVector(D, .5); m.quaternion.setFromUnitVectors(UP, D.normalize()); };
  /* P is a pose in flat angles, 0 is down for limbs and up for the body; y grows upwards here */
  function pose(P, side = 1) {
    const f = P.front, dir = (a, l) => [Math.sin(a * rad) * l, -Math.cos(a * rad) * l], hip = [0, 0, 0], T = [Math.sin(P.t * rad) * 64, Math.cos(P.t * rad) * 64, 0], nx = T[1] / 64, ny = -T[0] / 64, mid = [T[0] / 2 - nx * P.bend, T[1] / 2 - ny * P.bend, 0];
    const chain = (o, a, b, l1, l2, z2) => { const p = dir(a, l1), q = dir(b, l2), k = [o[0] + p[0], o[1] + p[1], o[2] + z2]; return [o, k, [k[0] + q[0], k[1] + q[1], k[2] + z2 * .4]]; };
    const arm = [0, 1].map(j => { const s = j ? -1 : 1; return chain([T[0] + (f ? s * 21 : 0) - (f ? 0 : ny * -4), T[1] - 4, f ? 0 : s * 24], P.ua[j], P.la[j], 33, 31, f ? 3 : 0); }), leg = [0, 1].map(j => { const s = j ? -1 : 1; return chain([f ? s * 10 : 0, 0, f ? 0 : s * 10], P.ul[j], P.ll[j], 44, 43, 0); });
    /* how a foot stands: flat, on its toes, lying back, or toes up */
    const FOOT = { flat:[12, -1.500], toes:[4, -11], back:[-12, -1], up:[2, 12] }, toe = leg.map((l, j) => { const e = l[2], v = FOOT[P.f?.[j]] || FOOT.flat; return f ? [e[0] + (e[0] >= 0 ? 3 : -3), e[1] - 2, e[2] + 12] : [e[0] + v[0], e[1] + v[1], e[2]]; });
    const hd = [T[0] + Math.sin(P.h * rad) * 37, T[1] + Math.cos(P.h * rad) * 37, 0], floor = Math.min(...arm.map(a => a[2][1] - 7), ...leg.map((l, j) => Math.min(l[2][1] - 8.600, l[1][1] - 9.400, toe[j][1] - 8)), -15, T[1] - 18, hd[1] - 20), xs = [hip, T, hd, ...arm.flat(), ...leg.flat()].map(q => q[0]), cx = (Math.min(...xs) + Math.max(...xs)) / 2;
    [0, 1].forEach(j => { span(arms[j][0], arm[j][0], arm[j][1]); span(arms[j][1], arm[j][1], arm[j][2]); const m = arm[j][0].map((v, i) => v + (arm[j][1][i] - v) * .36); span(sleeves[j], arm[j][0], m); hands[j].position.set(...arm[j][2]); span(legs[j][0], leg[j][0], leg[j][1]); span(legs[j][1], leg[j][1], leg[j][2]);
      const e = leg[j][2]; span(shoes[j], [e[0], e[1] - .500, e[2]], toe[j]); });
    { const up = [T[0] * .2, T[1] * .2, 0]; seat.position.set(0, 0, 0); seat.scale.set(1, .86, .84); span(low, up, [mid[0] + T[0] * .08, mid[1] + T[1] * .08, 0]); } span(high, mid, [T[0], T[1] - 0, 0]); high.scale.z = low.scale.z = .84; span(neck, T, hd); head.position.set(...hd); head.rotation.set(0, 0, 0); if (f) head.rotation.z = -P.h * 1.1 * rad; else { head.rotation.order = "ZYX"; head.rotation.y = Math.PI / 2; head.rotation.z = -P.h * rad; }
    body.position.set(-cx + (P.x || 0) * side, -floor + (P.y || 0) + (mat ? 3 : 0), 0); body.scale.x = side; if (side < 0) body.position.x = cx; root.children.length; body.rotation.y = 0; root.userData.turn = f ? .1 : -.34 * side;
  }
  return { root, pose, dispose:() => junk.forEach(q => q.dispose()) };
}
