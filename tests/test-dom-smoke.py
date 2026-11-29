#!/usr/bin/env python3
"""GHOSTED — DOM smoke test without a browser.

Concatenates the real ES modules into one script, runs them inside QuickJS with a
minimal DOM shim, then drives the app's own functions and the real event handlers
(add, wind through all five levels, exorcise, undo, bury, summon, reset, mute) and
asserts the DOM and state that result.

It caught a real bug while the project was being built: `renderTasks` appended a
new card twice, which a browser hides as a harmless move and a smoke test does
not.

Requires: pip install quickjs   (a ~1 MB pure binding, no Node, no browser)
Usage:    python3 tests/test-dom-smoke.py
"""
from __future__ import annotations

import re
import sys
from pathlib import Path

import quickjs

ROOT = Path(__file__).resolve().parent.parent

SHIM = r"""
// ---------- tiny DOM ----------
let __id = 0;
const ALL = [];
const TIMERS = [];
const INTERVALS = [];

function El(tag) {
  this.tagName = String(tag || "div").toUpperCase();
  this.className = "";
  this.dataset = {};
  this.attrs = {};
  this.children = [];
  this.parent = null;
  this._text = "";
  this.hidden = false;
  this.disabled = false;
  this.title = "";
  this.value = "";
  this.listeners = {};
  this.style = {
    _p: {},
    setProperty(k, v) { this._p[k] = v; },
    removeProperty(k) { delete this._p[k]; },
    getPropertyValue(k) { return this._p[k] || ""; },
  };
  this.classList = {
    _el: this,
    add(c) { const s = new Set(this._el.className.split(/\s+/).filter(Boolean)); s.add(c); this._el.className = [...s].join(" "); },
    remove(c) { const s = new Set(this._el.className.split(/\s+/).filter(Boolean)); s.delete(c); this._el.className = [...s].join(" "); },
    toggle(c, on) { const has = this.contains(c); if (on === undefined ? !has : on) this.add(c); else this.remove(c); },
    contains(c) { return this._el.className.split(/\s+/).includes(c); },
  };
  ALL.push(this);
}
Object.defineProperty(El.prototype, "textContent", {
  get() { return this._text + this.children.map((c) => c.textContent).join(""); },
  set(v) { this._text = String(v); this.children.length = 0; },
});
El.prototype.append = function (...nodes) {
  for (const n of nodes) { if (n == null) continue; n.parent = this; this.children.push(n); }
};
El.prototype.appendChild = function (n) {
  if (n.parent) { const i = n.parent.children.indexOf(n); if (i >= 0) n.parent.children.splice(i, 1); }
  n.parent = this; this.children.push(n); return n;
};
El.prototype.prepend = function (...nodes) { for (const n of nodes.slice().reverse()) { n.parent = this; this.children.unshift(n); } };
El.prototype.remove = function () {
  if (this.parent) { const i = this.parent.children.indexOf(this); if (i >= 0) this.parent.children.splice(i, 1); }
  this.parent = null;
};
El.prototype.setAttribute = function (k, v) { this.attrs[k] = String(v); };
El.prototype.getAttribute = function (k) { return this.attrs[k]; };
El.prototype.addEventListener = function (t, fn) { (this.listeners[t] = this.listeners[t] || []).push(fn); };
El.prototype.removeEventListener = function () {};
El.prototype.insertAdjacentHTML = function () {};
El.prototype.focus = function () {};
El.prototype.blur = function () {};
El.prototype.closest = function (sel) {
  let n = this;
  while (n) { if (matches(n, sel)) return n; n = n.parent; }
  return null;
};
El.prototype.getBoundingClientRect = function () { return { left: 10, top: 20, width: 400, height: 120, right: 410, bottom: 140 }; };
El.prototype.getContext = function () {
  return { setTransform() {}, clearRect() {}, beginPath() {}, arc() {}, fill() {}, fillStyle: "" };
};
El.prototype.querySelectorAll = function (sel) { return query(this, sel); };
El.prototype.querySelector = function (sel) { return query(this, sel)[0] || null; };

function matches(el, sel) {
  if (!el || !el.className && !el.attrs) return false;
  if (sel.startsWith(".")) return String(el.className).split(/\s+/).includes(sel.slice(1));
  if (sel.startsWith("#")) return el.attrs.id === sel.slice(1);
  if (sel.startsWith("[")) {
    const m = sel.match(/^\[([\w-]+)(?:=["']?([^"'\]]*)["']?)?\]$/);
    if (!m) return false;
    const key = m[1];
    const val = m[2];
    const v = key.startsWith("data-") ? el.dataset[key.slice(5).replace(/-([a-z])/g, (_, c) => c.toUpperCase())] : el.attrs[key];
    if (val === undefined) return v !== undefined;
    return String(v) === val;
  }
  return el.tagName === sel.toUpperCase();
}

function query(root, sel) {
  const out = [];
  const walk = (node) => {
    for (const child of node.children) { if (matches(child, sel)) out.push(child); walk(child); }
  };
  walk(root);
  return out;
}

const REGISTRY = {};
const BODY = new El("body");
globalThis.document = {
  body: BODY,
  createElement: (t) => new El(t),
  getElementById: (id) => REGISTRY[id] || null,
  querySelectorAll: (sel) => query(BODY, sel),
  querySelector: (sel) => query(BODY, sel)[0] || null,
  addEventListener() {},
  activeElement: null,
  hidden: false,
};

// every id in index.html becomes a stub element, nested where the page nests it
const html = __INDEX__;
const stack = [BODY];
const tagRe = /<(\/?)([a-zA-Z][\w-]*)([^>]*?)(\/?)>/g;
let m;
while ((m = tagRe.exec(html)) !== null) {
  const closing = m[1] === "/";
  const tag = m[2].toLowerCase();
  const attrs = m[3] || "";
  const selfClose = m[4] === "/" || ["br", "img", "meta", "link", "input", "path", "circle", "ellipse", "rect", "stop"].includes(tag);
  if (closing) { if (stack.length > 1) stack.pop(); continue; }
  const el = new El(tag);
  const cls = attrs.match(/class="([^"]*)"/);
  if (cls) el.className = cls[1];
  for (const idm of attrs.matchAll(/([\w-]+)="([^"]*)"/g)) {
    el.attrs[idm[1]] = idm[2];
    if (idm[1] === "id") REGISTRY[idm[2]] = el;
    if (idm[1] === "hidden") el.hidden = true;
  }
  el.parent = stack[stack.length - 1];
  stack[stack.length - 1].children.push(el);
  if (!selfClose) stack.push(el);
}

globalThis.window = globalThis;
globalThis.addEventListener = () => {};
globalThis.removeEventListener = () => {};
globalThis.devicePixelRatio = 2;
globalThis.setTimeout = (fn) => { TIMERS.push(fn); return TIMERS.length; };
globalThis.clearTimeout = () => {};
globalThis.setInterval = (fn) => { INTERVALS.push(fn); return INTERVALS.length; };
globalThis.clearInterval = () => {};
globalThis.requestAnimationFrame = () => 1;
globalThis.cancelAnimationFrame = () => {};
globalThis.performance = { now: () => Date.now() };
globalThis.CSS = { escape: (s) => String(s).replace(/"/g, '\\"') };
globalThis.crypto = { randomUUID: () => "id-" + (++__id) };
globalThis.matchMedia = () => ({ matches: false, addEventListener() {} });
const STORE = {};
globalThis.localStorage = {
  getItem: (k) => (k in STORE ? STORE[k] : null),
  setItem: (k, v) => { STORE[k] = String(v); },
  removeItem: (k) => { delete STORE[k]; },
};
globalThis.__flush = () => { const batch = TIMERS.splice(0, TIMERS.length); for (const fn of batch) fn(); };
globalThis.__doc = { ALL, REGISTRY, BODY, STORE };
"""

TESTS = r"""
// ---------- assertions ----------
const fails = [];
const checks = [];
function ok(label, cond) { checks.push(label); if (!cond) fails.push(label); }
function elById(id) { return document.getElementById(id); }
function cards() { return elById("taskList").children; }
function levelOf(i) { return cards()[i].dataset.haunt; }

ok("boots with an empty ledger", cards().length === 0);
ok("empty state visible when empty", elById("empty").hidden === false);
ok("body starts dormant", document.body.dataset.haunt === "0");
ok("legend built for five levels", elById("legendList").children.length === 5);
ok("meter built with five segments", elById("hauntMeter").children.length === 5);

addTask("Send the invoice");
ok("adding a task renders a card", cards().length === 1);
ok("fresh task is dormant", levelOf(0) === "0");
ok("card carries its text", cards()[0].querySelector(".task__text").textContent === "Send the invoice");
ok("card exposes an exorcise action", !!cards()[0].querySelector('[data-action="exorcise"]'));
ok("card announces its stage", cards()[0].querySelector(".task__stage").textContent === "DORMANT");

windTheClock();
ok("one night makes a task restless", levelOf(0) === "1");
ok("room reacts to the level", document.body.dataset.haunt === "1");
ok("house caption follows the level", elById("hauntCaption").textContent.includes("RESTLESS"));

for (let i = 0; i < 3; i++) windTheClock();
ok("four nights is stirring", levelOf(0) === "2");

for (let i = 0; i < 3; i++) windTheClock();
ok("seven nights is possessed", levelOf(0) === "3");

for (let i = 0; i < 4; i++) windTheClock();
ok("eleven nights is vengeful", levelOf(0) === "4");
ok("whisper appears on the card at high levels", cards()[0].querySelector(".task__whisper").textContent.length > 3);
ok("night counter counts the winds", elById("nightNum").textContent === "12");

const taskId = cards()[0].dataset.id;
exorciseTask(taskId);
ok("exorcism waits for the burn", cards().length === 1);
__flush();
ok("exorcism removes the card", cards().length === 0);
ok("exorcism releases a soul", elById("soulCount").textContent === "1");
ok("empty state returns", elById("empty").hidden === false);

addTask("Call the plumber");
const buryId = cards()[0].dataset.id;
buryTask(buryId);
ok("burying removes the card", cards().length === 0);
ok("burying counts as buried alive", elById("buryCount").textContent === "1 buried alive");
ok("burying does not release a soul", elById("soulCount").textContent === "1");

summonHaunt();
ok("summon adds three samples", cards().length === 3);
const levels = cards().map((c) => c.dataset.haunt).sort().join(",");
ok("samples span the ladder", levels === "1,3,4");
ok("house takes the worst level", document.body.dataset.haunt === "4");
ok("ledger summary mentions the states", elById("ledgerStatus").textContent.length > 10);

ok("state persisted under the versioned key", !!STORE["ghosted.v1"]);
ok("stored state holds three tasks", JSON.parse(STORE["ghosted.v1"]).tasks.length === 3);

burnLedger();
burnLedger();
ok("burning twice clears the ledger", cards().length === 0);
ok("burning resets souls", elById("soulCount").textContent === "0");
const persisted = JSON.parse(STORE["ghosted.v1"] || "null");
ok("a burned ledger persists as an empty house", persisted && persisted.tasks.length === 0 && persisted.souls === 0);

// real event wiring ------------------------------------------------
const form = elById("addForm");
const input = elById("taskInput");
form.listeners.submit[0]({ preventDefault() {} });
ok("empty submit adds nothing", cards().length === 0);
input.value = "   ";
form.listeners.submit[0]({ preventDefault() {} });
ok("whitespace submit adds nothing", cards().length === 0);
input.value = "Pay the water bill";
form.listeners.submit[0]({ preventDefault() {} });
ok("form submit adds a card", cards().length === 1);
ok("input cleared after submit", input.value === "");

exorciseTask(cards()[0].dataset.id);
__flush();
ok("second soul released", elById("soulCount").textContent === "1");
const toastBox = elById("toasts");
const lastToast = toastBox.children[toastBox.children.length - 1];
const undoBtn = lastToast.children.find((c) => c.className === "toast__undo");
ok("undo is offered", !!undoBtn);
undoBtn.listeners.click[0]();
ok("undo restores the card", cards().length === 1);
ok("undo takes the soul back", elById("soulCount").textContent === "0");

const sound = elById("soundBtn");
sound.listeners.click[0]();
ok("mute toggles the label", elById("soundLabel").textContent === "sound off");
ok("mute updates aria-pressed", sound.getAttribute("aria-pressed") === "false");

globalThis.__RESULT = JSON.stringify({ total: checks.length, failures: fails });
"""


def build_bundle() -> str:
    files = ["haunts.js", "storage.js", "particles.js", "audio.js", "ui.js", "main.js"]
    parts = []
    for name in files:
        src = (ROOT / "assets/js" / name).read_text(encoding="utf-8")
        src = re.sub(r"^\s*import\s+[\s\S]*?;\s*$", "", src, flags=re.M)
        src = re.sub(r"^export\s+(const|function|class|let|var)\s", r"\1 ", src, flags=re.M)
        src = re.sub(r"^export\s*\{[^}]*\}\s*;?\s*$", "", src, flags=re.M)
        parts.append(f"// ===== {name} =====\n{src}")
    return "\n".join(parts)


def main() -> int:
    index = (ROOT / "index.html").read_text(encoding="utf-8")
    ctx = quickjs.Context()
    shim = SHIM.replace("__INDEX__", "`" + index.replace("`", "\\`").replace("\\", "\\\\").replace("${", "\\${") + "`")
    try:
        ctx.eval(shim)
    except Exception as exc:  # noqa: BLE001
        print("shim failed:", exc)
        return 1

    bundle = build_bundle()
    program = bundle + "\n" + TESTS
    try:
        ctx.eval(program)
    except Exception as exc:  # noqa: BLE001
        print("app threw at runtime:", exc)
        return 1

    import json
    result = json.loads(ctx.get("__RESULT") or '{"total":0,"failures":["no result"]}')
    checks = [0] * result["total"]
    fails = result["failures"]
    if fails:
        print(f"✗ {len(fails)} of {len(checks)} smoke checks failed")
        for f in fails:
            print("  -", f)
        return 1
    print(f"✓ DOM smoke test: {len(checks)} checks passed (boot, add, 5 levels, exorcise, bury, summon, reset)")
    return 0


if __name__ == "__main__":
    sys.exit(main())
