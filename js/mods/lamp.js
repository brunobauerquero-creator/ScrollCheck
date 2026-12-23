/* For nights without sleep. The lighthouse breathes: bright while you breathe in, dark while you breathe out.
   With every breath the screen gets darker, until there is nothing left to look at. */
export default {
  id:"lamp", title:"The lighthouse", about:"A light that breathes with you and gets darker with every breath, until the screen is black. In your place it is your own lighthouse.",
  states:{ "First breaths":{ breaths:30 }, "Halfway":{ breaths:30, from:15 }, "Last breath":{ breaths:4, from:3 } },
  create(env, o) {
    const { host, el } = env, IN = 4, OUT = 6, n = o.breaths || 30, own = o.sky !== "place", box = el("div", "lp" + (own ? " lp-own" : ""), `${own ? `<svg viewBox="0 0 390 700" preserveAspectRatio="xMidYMax slice" aria-hidden="true"><defs><radialGradient id="lp-g"><stop offset="0" stop-color="#FFE9A8"/><stop offset=".35" stop-color="#FFE9A8" stop-opacity=".45"/><stop offset="1" stop-color="#FFE9A8" stop-opacity="0"/></radialGradient></defs><g class="lp-beam"><path d="M196 300 L-260 170 V430 Z"/><path d="M196 300 L650 170 V430 Z"/></g><circle class="lp-halo" cx="196" cy="300" r="170" fill="url(#lp-g)"/><path d="M150 640 q46 -22 92 0 v70 h-92z" fill="#2B3A66"/><path d="M174 330 h44 l12 300 h-68z" fill="#D8D3E8"/><path d="M171 400 h50 l3 60 h-56z M165 520 h62 l3 60 h-68z" fill="#C8604F"/><rect x="176" y="282" width="40" height="40" rx="4" fill="#FFE9A8" class="lp-room"/><path d="M168 284 L196 256 L224 284Z" fill="#17213F"/><rect x="166" y="322" width="60" height="10" rx="4" fill="#17213F"/></svg>` : ""}<div class="lp-dark"></div><div class="lp-t"><h2>Follow the light</h2><p>In while it grows, out while it fades.</p></div>`);
    host.append(box); const dark = box.querySelector(".lp-dark"), T = box.querySelector(".lp-t"), h2 = T.querySelector("h2"), p = T.querySelector("p"); let t = (o.from || 0) * (IN + OUT) - (o.from ? 0 : 3), last = "", over = false, lift = 0;
    const ease = (v) => .5 - Math.cos(Math.PI * v) / 2;
    const now = () => { const c = t < 0 ? 0 : t % (IN + OUT); return t < 0 ? 0 : c < IN ? ease(c / IN) : 1 - ease((c - IN) / OUT); };
    const deep = () => Math.max(0, Math.min(1, t / (n * (IN + OUT))));
    env.on(host, "pointerdown", () => { lift = 1; });
    function step(dt) {
      if (over) return; t += dt; lift = Math.max(0, lift - dt / 7); const on = now(), d = deep(), c = t % (IN + OUT), w = t < 0 ? "" : c < IN ? "In" : "Out", br = Math.floor(t / (IN + OUT));
      box.style.setProperty("--on", on.toFixed(3)); dark.style.opacity = String(Math.min(1, (d * 1.02) ** .8 * (1 - lift * .5) + (d > .97 ? 1 : 0))); T.style.opacity = String(br < 5 || t < 0 ? .92 - Math.max(0, d) * 2 : Math.max(lift * .7, 0));
      if (w && w !== last) { last = w; h2.textContent = w === "In" ? "Breathe in" : "Breathe out"; p.textContent = br === 2 ? "If a thought comes, let the beam pass over it." : br === 4 ? "I'll stop talking now." : ""; if (br < 5) env.say(h2.textContent); env.buzz(w === "In" ? 14 : 0); }
      if (t >= n * (IN + OUT)) { over = true; dark.style.opacity = "1"; T.style.opacity = "0"; env.done({ dark:true }); }
    }
    return { start() { env.loop(step, env.reduced ? 5 : 30); }, phase:() => ({ on:.12 + now() * .88, turn:env.reduced ? 0 : t * .16, deep:deep() }) };
  },
};
