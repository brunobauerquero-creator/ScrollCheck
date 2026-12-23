/* How the small person can look. A look is a handful of numbers and words, chosen by the person or left alone.
   Nothing is guessed from a name, an age or a city. */
export const SKIN = ["#F8D7C0", "#EFC1A0", "#DDA57F", "#C68B63", "#A96F49", "#875437", "#673D27", "#482A1C"];
export const HAIRCOLOR = ["#1C1B22", "#3B2620", "#6A4129", "#A06A3B", "#D9AE68", "#B4502F", "#A9A7AE", "#E9E6EA"];
export const CLOTH = ["#FF6F59", "#FEC601", "#66C7F4", "#3E6FA3", "#4DA086", "#8E7CC3", "#FFF6EC", "#2A3560"];
export const HAIR = { short:"Short", buzz:"Buzzed", waves:"Swept", curls:"Curls", afro:"Afro", bob:"Bob", tail:"Ponytail", bun:"Bun", scarf:"Headscarf", none:"None" };
export const TOP = { tee:"T-shirt", long:"Long sleeves", tank:"Sleeveless" }, LEGS = { long:"Long", shorts:"Shorts" }, BEARD = ["None", "Stubble", "Beard"], BUILD = ["Slim", "Medium", "Broad"];
export const START = { skin:3, hair:"short", hairColor:0, beard:0, glasses:false, build:1, top:"tee", topColor:0, legs:"long", legsColor:7 };
const pick = (v, n, or) => Number.isInteger(v) && v >= 0 && v < n ? v : or;
/* unknown or missing values fall back to the start, so a figure can always be drawn */
export const clean = (l) => { const o = l && typeof l === "object" ? l : {}; return { skin:pick(o.skin, 8, START.skin), hair:HAIR[o.hair] ? o.hair : START.hair, hairColor:pick(o.hairColor, 8, START.hairColor), beard:pick(o.beard, 3, 0), glasses:!!o.glasses, build:pick(o.build, 3, 1), top:TOP[o.top] ? o.top : "tee", topColor:pick(o.topColor, 8, 0), legs:LEGS[o.legs] ? o.legs : "long", legsColor:pick(o.legsColor, 8, 7) }; };
export const mixHex = (a, b, k) => { const h = (s) => [1, 3, 5].map(i => parseInt(s.slice(i, i + 2), 16)), p = h(a), q = h(b); return "#" + p.map((v, i) => Math.round(v + (q[i] - v) * k).toString(16).padStart(2, "0")).join(""); };
/* everything a drawing needs, worked out once */
export function colours(l) { const skin = SKIN[l.skin]; return { skin, shade:mixHex(skin, "#7A2E1E", .22), lip:mixHex(skin, "#A23A3A", .42), hair:HAIRCOLOR[l.hairColor], top:CLOTH[l.topColor], hem:mixHex(CLOTH[l.topColor], "#1F2A44", .14), legs:CLOTH[l.legsColor], shoe:l.legsColor === 6 ? "#3E6FA3" : "#FFF6EC", sole:"#FFFFFF", scarf:l.hairColor === 7 ? "#F3EAF1" : HAIRCOLOR[l.hairColor] === "#1C1B22" ? "#3E6FA3" : mixHex(HAIRCOLOR[l.hairColor], "#8E7CC3", .45) }; }
