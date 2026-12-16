// tests/test_smoke.mjs — DOM-stub smoke test: boots the whole engine from
// js/app.js against a hand-rolled DOM parsed from index.html and exercises the
// real flows end to end: init, keypad, Ans, repeat-equals, angle toggle, the
// modal key guard, history filter/delete/reuse, settings handlers, the
// dblclick copy guard and share/launch-hash deep links.
// Run with: node tests/test_smoke.mjs
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";

const here = dirname(fileURLToPath(import.meta.url));
const read = (p) => readFileSync(join(here, "..", p), "utf8");
const pageHtml = read("index.html");
const engineSrc = read("js/app.js");
const markup = pageHtml.slice(0, pageHtml.indexOf('<script id="calcEngine">'));
if (markup.length < 1000) {
  console.error("FAIL: could not locate the calcEngine anchor in index.html");
  process.exit(1);
}

let pass = 0;
let fail = 0;
function check(label, got, want) {
  const gotJson = JSON.stringify(got);
  const wantJson = JSON.stringify(want);
  if (gotJson === wantJson) pass += 1;
  else {
    fail += 1;
    console.error(`FAIL ${label}: got ${gotJson} want ${wantJson}`);
  }
}
function checkTrue(label, cond) {
  if (cond) pass += 1;
  else { fail += 1; console.error(`FAIL ${label}`); }
}

class El {
  constructor(tag) {
    this.tagName = String(tag).toUpperCase();
    this.attrs = Object.create(null);
    this.dataset = {};
    this.style = {};
    this.children = [];
    this.value = "";
    this.checked = false;
    this.disabled = false;
    this.hidden = false;
    this.options = [];
    this.selectedIndex = -1;
    this._text = "";
    this._html = "";
    this._classes = new Set();
    this._ls = Object.create(null);
    const self = this;
    this.classList = {
      add: (...cs) => cs.forEach((c) => self._classes.add(c)),
      remove: (...cs) => cs.forEach((c) => self._classes.delete(c)),
      toggle: (c, force) => {
        const on = force === undefined ? !self._classes.has(c) : !!force;
        if (on) self._classes.add(c);
        else self._classes.delete(c);
        return on;
      },
      contains: (c) => self._classes.has(c),
    };
  }
  get textContent() { return this._text; }
  set textContent(v) { this._text = String(v); }
  get innerHTML() { return this._html; }
  set innerHTML(v) { this._html = String(v); }
  setAttribute(k, v) { this.attrs[k] = String(v); }
  getAttribute(k) { return k in this.attrs ? this.attrs[k] : null; }
  removeAttribute(k) { delete this.attrs[k]; }
  hasAttribute(k) { return k in this.attrs; }
  addEventListener(type, fn) { (this._ls[type] = this._ls[type] || []).push(fn); }
  dispatch(type, evt) { (this._ls[type] || []).slice().forEach((fn) => fn(evt)); }
  focus() {}
  select() {}
  click() { this.dispatch("click", { target: this, preventDefault() {} }); }
  contains() { return false; }
  querySelector() { return null; }
  querySelectorAll() { return []; }
  closest() { return null; }
  appendChild(c) { this.children.push(c); return c; }
  remove() {}
}

const ctxMethods = ["setTransform", "clearRect", "fillRect", "beginPath", "moveTo", "lineTo", "stroke", "fillText"];
function makeCanvas() {
  const el = new El("canvas");
  const ctx = {};
  for (const m of ctxMethods) ctx[m] = () => {};
  el.getContext = () => ctx;
  return el;
}

function boot(opts = {}) {
  const ids = new Map();
  const allEls = new Set();
  const btns = [];
  const baseChips = [];
  const swatchBtns = [];
  const modalEls = [];
  const sciRowEls = [];
  const clipWrites = [];
  const store = new Map();
  const winLs = Object.create(null);
  const docLs = Object.create(null);
  const mk = (el) => { allEls.add(el); return el; };

  for (const m of markup.matchAll(/\bid="([^"]+)"/g)) {
    ids.set(m[1], mk(new El("div")));
  }
  for (const m of markup.matchAll(/<(input|select)\b([^>]*)>/g)) {
    const idM = /\bid="([^"]+)"/.exec(m[2]);
    const valM = /\bvalue="([^"]*)"/.exec(m[2]);
    if (idM && ids.has(idM[1]) && valM) ids.get(idM[1]).value = valM[1];
  }
  for (const m of markup.matchAll(/<button\b([^>]*)>/g)) {
    const attrs = m[1];
    const idM = /\bid="([^"]+)"/.exec(attrs);
    let el;
    if (idM && ids.has(idM[1])) el = ids.get(idM[1]);
    else { el = mk(new El("button")); if (idM) ids.set(idM[1], el); }
    el.tagName = "BUTTON";
    const cls = /\bclass="([^"]*)"/.exec(attrs);
    if (cls) cls[1].split(/\s+/).filter(Boolean).forEach((c) => el._classes.add(c));
    for (const d of attrs.matchAll(/\bdata-([a-z]+)="([^"]*)"/g)) el.dataset[d[1]] = d[2];
    if (el._classes.has("btn")) btns.push(el);
    if (el._classes.has("base-chip")) baseChips.push(el);
    if ("theme" in el.dataset) swatchBtns.push(el);
  }
  for (const m of markup.matchAll(/<div class="greenit-modal"([^>]*)>/g)) {
    const idM = /\bid="([^"]+)"/.exec(m[1]);
    if (!idM || !ids.has(idM[1])) continue;
    const el = ids.get(idM[1]);
    // Mirror the static markup attributes (aria-hidden/inert) onto the stub.
    for (const a of m[1].matchAll(/\b(aria-[a-z]+|inert|role)="?([^"\s>]*)"?/g)) {
      if (a[2] === "" ) el.setAttribute(a[1], "");
      else if (a[2]) el.setAttribute(a[1], a[2]);
    }
    modalEls.push(el);
  }
  const sciRowCount = (markup.match(/class="key-row sci-row"/g) || []).length;
  for (let i = 0; i < sciRowCount; i++) sciRowEls.push(mk(new El("div")));
  if (ids.has("graphCanvas")) {
    const canvas = makeCanvas();
    allEls.add(canvas);
    ids.set("graphCanvas", canvas);
  }
  // The units selects start empty in markup and are populated by refreshUnits;
  // give the stubs the same first-option values the real DOM would have.
  if (ids.has("unitCat")) ids.get("unitCat").value = "length";
  if (ids.has("unitFrom")) ids.get("unitFrom").value = "m";
  if (ids.has("unitTo")) ids.get("unitTo").value = "km";

  const htmlEl = mk(new El("html"));
  const doc = {
    documentElement: htmlEl,
    body: mk(new El("body")),
    activeElement: null,
    getElementById: (id) => ids.get(id) || null,
    querySelectorAll: (sel) => {
      if (sel === ".btn") return btns;
      if (sel === ".base-chip") return baseChips;
      if (sel === ".theme-swatches button") return swatchBtns;
      if (sel === ".greenit-modal") return modalEls;
      if (sel === ".key-row.sci-row") return sciRowEls;
      return [];
    },
    querySelector: () => null,
    createElement: (tag) => mk(new El(tag)),
    addEventListener: (type, fn) => { (docLs[type] = docLs[type] || []).push(fn); },
    contains: (el) => allEls.has(el),
  };
  const win = {
    matchMedia: () => ({ matches: false, addEventListener: () => {} }),
    addEventListener: (type, fn) => { (winLs[type] = winLs[type] || []).push(fn); },
    devicePixelRatio: 1,
  };
  const loc = { hash: opts.hash || "", search: opts.search || "", origin: "https://smoke.test", pathname: "/CalculaHTML/" };
  const nav = { clipboard: { writeText: (t) => { clipWrites.push(String(t)); return Promise.resolve(); } } };
  const ls = {
    getItem: (k) => (store.has(k) ? store.get(k) : null),
    setItem: (k, v) => { store.set(k, String(v)); },
    removeItem: (k) => { store.delete(k); },
  };
  const gcs = () => ({ getPropertyValue: () => "" });

  new Function(
    "window", "document", "location", "navigator", "localStorage",
    "getComputedStyle", "prompt", "URL", "Blob", "setTimeout", "clearTimeout",
    "requestAnimationFrame", "cancelAnimationFrame",
    engineSrc,
  )(
    win, doc, loc, nav, ls, gcs, () => null,
    { createObjectURL: () => "blob:stub", revokeObjectURL: () => {} },
    class Blob { constructor(parts, o) { this.parts = parts; this.type = (o || {}).type; } },
    () => 0, () => {},
    () => 1, () => {},
  );

  const el = (id) => ids.get(id);
  const key = (k, o = {}) => {
    const evt = {
      key: k, metaKey: false, ctrlKey: false, shiftKey: false, altKey: false,
      target: o.target || { tagName: "BODY" },
      preventDefault() { evt.defaultPrevented = true; },
    };
    (winLs.keydown || []).forEach((fn) => fn(evt));
    return evt;
  };
  const press = (action, value) => {
    const btn = btns.find((b) => b.dataset.action === action && (value === undefined || b.dataset.value === String(value)));
    if (!btn) throw new Error(`no keypad button for ${action}/${value}`);
    btn.click();
  };
  return {
    ids, btns, baseChips, swatchBtns, modalEls, sciRowEls, clipWrites, store, winLs, docLs, htmlEl,
    el, key, press,
    result: () => el("result").textContent,
    expr: () => el("expr").textContent,
    toast: () => el("toast").textContent,
    historyHtml: () => el("historyList").innerHTML,
  };
}

// ---- init
{
  const h = boot();
  check("init: result starts at 0", h.result(), "0");
  check("init: angle indicator is DEG", h.el("angleIndicator").textContent, "DEG");
  check("init: theme follows the (light) system stub", h.htmlEl.getAttribute("data-theme"), "light");
  checkTrue("init: history tape empty", h.historyHtml().includes("No calculations yet"));
  checkTrue("init: every modal starts inert + aria-hidden", h.modalEls.length === 5 &&
    h.modalEls.every((m) => m.hasAttribute("inert") && m.getAttribute("aria-hidden") === "true"));
  check("init: 18 theme swatches wired", h.swatchBtns.length, 18);
  checkTrue("init: keypad buttons wired", h.btns.length >= 50);
}

// ---- keypad flow, history, grouping, settings
{
  const h = boot();
  h.press("digit", "2"); h.press("op", "+"); h.press("digit", "3"); h.press("equals");
  check("keypad: 2 + 3 = 5", h.result(), "5");
  check("keypad: expression line shows the finished chain", h.expr(), "2 + 3");
  checkTrue("keypad: history row rendered", h.historyHtml().includes("2 + 3") && h.historyHtml().includes(">5<"));
  checkTrue("keypad: history persisted", (h.store.get("calc-history") || "").includes("2 + 3"));

  // Ans recall: replaces a cleared entry, appends to a live one.
  h.press("clear");
  h.press("ans");
  check("ans: recalls the last answer into a cleared entry", h.result(), "5");
  h.press("digit", "1");
  check("ans: live entry stays editable", h.result(), "51");
  h.press("ans");
  check("ans: appends to a live entry", h.result(), "515");
  h.press("clear");

  // Repeat-equals: 2 + 3 = 5, then 8, then 11.
  h.press("digit", "2"); h.press("op", "+"); h.press("digit", "3"); h.press("equals");
  h.press("equals");
  check("repeat: = again adds the operand once more", h.result(), "8");
  h.press("equals");
  check("repeat: and once more", h.result(), "11");
  h.press("clear");

  // Thousands grouping + the settings change handler.
  h.press("digit", "1"); h.press("digit", "2"); h.press("digit", "3"); h.press("digit", "4");
  h.press("op", "+");
  h.press("digit", "5"); h.press("digit", "6"); h.press("digit", "7"); h.press("digit", "8");
  h.press("equals");
  check("display: thousands separators on by default", h.result(), "6,912");
  (h.docLs.change || []).forEach((fn) => fn({ target: { id: "setThousands", checked: false } }));
  check("settings: thousands off re-renders ungrouped", h.result(), "6912");
  (h.docLs.change || []).forEach((fn) => fn({ target: { id: "setThousands", checked: true } }));
  (h.docLs.change || []).forEach((fn) => fn({ target: { id: "setPrecision", value: "8" } }));
  checkTrue("settings: precision persisted", (h.store.get("calc-settings") || "").includes('"precision":8'));
  h.press("clear");

  // dblclick copy: works on a value, refuses on Error (the Copy button is
  // disabled in that same state).
  h.press("digit", "9");
  h.el("result").dispatch("dblclick", {});
  check("copy: dblclick copies the value", h.clipWrites[h.clipWrites.length - 1], "9");
  h.press("clear");
  h.press("digit", "5"); h.press("op", "/"); h.press("digit", "0"); h.press("equals");
  check("error: division by zero shows Error", h.result(), "Error");
  check("error: Copy button disabled", h.el("copyBtn").disabled, true);
  const writesBefore = h.clipWrites.length;
  h.el("result").dispatch("dblclick", {});
  check("copy: dblclick refuses on Error", h.clipWrites.length, writesBefore);
}

// ---- angle toggle: text, aria-label and persistence
{
  const h = boot();
  h.el("angleIndicator").click();
  check("angle: toggles to RAD", h.el("angleIndicator").textContent, "RAD");
  checkTrue("angle: aria-label updated", h.el("angleIndicator").getAttribute("aria-label").includes("RAD"));
  check("angle: persisted", h.store.get("calc-angle"), "rad");
  h.el("angleIndicator").click();
  check("angle: toggles back to DEG", h.el("angleIndicator").textContent, "DEG");
  check("angle: persisted back", h.store.get("calc-angle"), "deg");
  checkTrue("angle: aria-label mentions radians again", h.el("angleIndicator").getAttribute("aria-label").includes("radians"));
}

// ---- keyGuard: modals own the keyboard
{
  const h = boot();
  h.press("digit", "7"); // leave a value that would betray a key leak
  h.key("g");
  check("guard: g opens the graph", h.el("graphModal").classList.contains("show"), true);
  check("guard: graph modal exposed to AT", h.el("graphModal").getAttribute("aria-hidden"), "false");
  checkTrue("guard: inert removed while open", !h.el("graphModal").hasAttribute("inert"));
  h.key("5");
  check("guard: digits are swallowed", h.result(), "7");
  h.key("+");
  check("guard: operators are swallowed", h.result(), "7");
  h.key("z", { ctrlKey: true });
  check("guard: Ctrl+Z never reaches undo", h.result(), "7");
  h.key("Escape");
  check("guard: Esc closes the graph", h.el("graphModal").classList.contains("show"), false);
  checkTrue("guard: inert restored on close", h.el("graphModal").hasAttribute("inert"));
  h.key("g");
  h.key("Escape", { target: { tagName: "INPUT" } });
  check("guard: Esc from a field closes the graph", h.el("graphModal").classList.contains("show"), false);
  h.key("?");
  check("guard: ? opens help", h.el("helpModal").classList.contains("show"), true);
  h.key("g");
  check("guard: g cannot stack the graph over help", h.el("graphModal").classList.contains("show"), false);
  h.key("?");
  check("guard: ? closes help", h.el("helpModal").classList.contains("show"), false);

  // Units: real conversion through the modal, then the swallow + Esc path.
  h.press("clear"); h.press("digit", "5");
  h.key("u");
  check("guard: u opens units", h.el("unitsModal").classList.contains("show"), true);
  check("units: 5 m converts to km", h.el("unitOut").textContent, "0.005");
  check("units: status line explains the conversion", h.el("unitMsg").textContent, "5 m = 0.005 km");
  h.key("5");
  check("guard: digits are swallowed with units open", h.result(), "5");
  h.key("Escape");
  check("guard: Esc closes units", h.el("unitsModal").classList.contains("show"), false);
}

// ---- history filter, delete with original index, reuse
{
  const h = boot();
  h.press("digit", "1"); h.press("op", "+"); h.press("digit", "1"); h.press("equals");
  h.press("digit", "1"); h.press("digit", "2"); h.press("digit", "3"); h.press("digit", "4");
  h.press("op", "+");
  h.press("digit", "5"); h.press("digit", "6"); h.press("digit", "7"); h.press("digit", "8");
  h.press("equals");
  const search = h.el("historySearch");
  search.value = "zzz";
  search.dispatch("input", {});
  checkTrue("filter: no-match message", h.historyHtml().includes("No matches"));
  search.value = "1 + 1";
  search.dispatch("input", {});
  checkTrue("filter: matching row keeps its original index", h.historyHtml().includes('data-i="1"'));
  checkTrue("filter: non-matching rows hidden", !h.historyHtml().includes("5678"));
  search.dispatch("keydown", { key: "Escape" });
  checkTrue("filter: Escape clears the query", h.historyHtml().includes("5678"));
  const delStub = { dataset: { del: "1" }, closest: (sel) => (sel === ".hist-del" ? delStub : null) };
  h.el("historyList").dispatch("click", {
    target: { closest: (sel) => (sel === ".hist-del" ? delStub : null) },
  });
  checkTrue("filter: delete hits the right entry", !h.historyHtml().includes("1 + 1") && h.historyHtml().includes("5678"));
  h.el("clearHistory").dispatch("click", {});
  checkTrue("filter: clear empties the tape", h.historyHtml().includes("No calculations yet"));

  // Reuse a result from the tape.
  h.press("digit", "6"); h.press("op", "*"); h.press("digit", "7"); h.press("equals");
  check("reuse: computed 42", h.result(), "42");
  h.press("clear");
  h.el("historyList").dispatch("click", {
    target: { closest: (sel) => (sel === ".row" ? { dataset: { i: "0" } } : null) },
  });
  check("reuse: row click loads the result", h.result(), "42");
  check("reuse: toast confirms", h.toast(), "Result loaded");
}

// ---- mode toggle announces and hides the sci rows
{
  const h = boot();
  h.el("modeToggle").dispatch("click", {});
  check("mode: html data-mode flips", h.htmlEl.getAttribute("data-mode"), "basic");
  check("mode: toggle label flips", h.el("modeToggle").textContent, "Basic");
  check("mode: aria-pressed tracks the label", h.el("modeToggle").getAttribute("aria-pressed"), "false");
  checkTrue("mode: sci rows hidden", h.sciRowEls.length > 0 && h.sciRowEls.every((c) => c.style.display === "none"));
  check("mode: announced to screen readers", h.el("calcAnnounce").textContent, "Basic mode");
  check("mode: persisted", h.store.get("calc-mode"), "basic");
  h.el("modeToggle").dispatch("click", {});
  check("mode: back to scientific", h.el("modeToggle").getAttribute("aria-pressed"), "true");
  checkTrue("mode: sci rows restored", h.sciRowEls.every((c) => c.style.display === ""));
}

// ---- launch-hash deep links do not collide with share fragments
{
  const h = boot({ hash: "#graph" });
  check("launch: #graph opens the graph modal", h.el("graphModal").classList.contains("show"), true);
  check("launch: no share restore happened", h.result(), "0");
  h.key("Escape");
  check("launch: the deep-linked modal closes normally", h.el("graphModal").classList.contains("show"), false);

  const share = "#q=" + encodeURIComponent(JSON.stringify({ e: "1+1", r: "2" }));
  const s = boot({ hash: share });
  check("share: result restored", s.result(), "2");
  check("share: expression line restored", s.expr(), "1+1");
  check("share: toast confirms", s.toast(), "Shared calculation loaded");
  checkTrue("share: loaded into the tape", s.historyHtml().includes("1+1"));
  check("share: no modal deep-link fired", s.el("graphModal").classList.contains("show"), false);

  const none = boot({ hash: "#not-a-deep-link" });
  check("launch: unknown fragments are ignored", none.result(), "0");

  // XSS: a hostile share-link expression must render escaped in the tape.
  const hostile = "#q=" + encodeURIComponent(JSON.stringify({ e: '<img src=x onerror=alert(1)>', r: "1" }));
  const x = boot({ hash: hostile });
  checkTrue("xss: history renders escaped, never as markup",
    x.historyHtml().includes("&lt;img") && !x.historyHtml().includes("<img"));
  check("xss: the hostile expression stays inert text", x.result(), "1");
}

console.log(`smoke: ${pass} passed, ${fail} failed`);
process.exit(fail === 0 ? 0 : 1);