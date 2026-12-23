/* Update in place: turns the page into the new HTML by changing only what differs.
   Elements with data-mod belong to a living module (canvas, film, player): their attributes update, their inside is never touched. */
function morph(root, html) {
  const t = document.createElement("template");
  t.innerHTML = html;
  morphChildren(root, t.content);
}
function morphKey(n) {
  if (n.nodeType !== 1) return "";
  const d = n.dataset || {};
  return d.key || n.id || (d.mod ? "mod:" + d.mod : "") || (d.act && d.v !== undefined ? `${n.nodeName}:${d.act}:${d.v}:${d.p || ""}` : "");
}
function morphChildren(from, to) {
  const keyed = new Map();
  for (const n of from.childNodes) { const k = morphKey(n); if (k && !keyed.has(k)) keyed.set(k, n); }
  let cur = from.firstChild;
  for (const want of [...to.childNodes]) {
    const k = morphKey(want);
    let have = null;
    if (k) { have = keyed.get(k) || null; keyed.delete(k); }
    else { have = cur; while (have && (morphKey(have) || have.nodeName !== want.nodeName)) have = have.nextSibling; }
    if (have && have.nodeName === want.nodeName) {
      if (have === cur) cur = cur.nextSibling; else from.insertBefore(have, cur);
      morphNode(have, want);
    } else from.insertBefore(want, cur);
  }
  while (cur) { const next = cur.nextSibling; cur.remove(); cur = next; }
}
function morphNode(have, want) {
  if (have.nodeType !== 1) { if (have.nodeValue !== want.nodeValue) have.nodeValue = want.nodeValue; return; }
  const live = !!have.dataset?.mod, isDetails = have.nodeName === "DETAILS";
  for (const a of [...have.attributes]) {
    if (want.hasAttribute(a.name) || (isDetails && a.name === "open") || (live && ["style", "data-state", "class"].includes(a.name))) continue;
    have.removeAttribute(a.name);
  }
  for (const a of want.attributes) {
    if (isDetails && a.name === "open") continue;
    // a module puts its own classes on its host: the page may add to them, never replace them
    if (live && a.name === "class") { have.classList.add(...want.classList); continue; }
    if (have.getAttribute(a.name) !== a.value) have.setAttribute(a.name, a.value);
  }
  if (live) return;
  if (have.nodeName === "INPUT" || have.nodeName === "TEXTAREA") {
    const v = have.nodeName === "INPUT" ? want.getAttribute("value") ?? "" : want.value;
    if (have !== document.activeElement && have.type !== "file" && have.value !== v) have.value = v;
    return;
  }
  morphChildren(have, want);
}
