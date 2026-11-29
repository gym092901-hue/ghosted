/**
 * GHOSTED — the wiring.
 *
 * State lives in localStorage, the haunting is computed from time, the UI is
 * rendered by ui.js, and the house scores itself in audio.js.
 */

import { load, save, clear, newState, makeId } from "./storage.js";
import { HauntAudio } from "./audio.js";
import { Dust } from "./particles.js";
import { LEVELS, NIGHT_MS, houseLevel, levelFor, whisperFor } from "./haunts.js";
import { buildLegend, buildMeter, renderTasks, renderHouse, setWhisper, toast } from "./ui.js";

const refs = {
  gate: document.getElementById("gate"),
  lightBtn: document.getElementById("lightBtn"),
  gateNote: document.getElementById("gateNote"),
  enterBtn: document.getElementById("enterBtn"),
  app: document.getElementById("app"),
  nightNum: document.getElementById("nightNum"),
  soundBtn: document.getElementById("soundBtn"),
  soundLabel: document.getElementById("soundLabel"),
  windBtn: document.getElementById("windBtn"),
  addForm: document.getElementById("addForm"),
  taskInput: document.getElementById("taskInput"),
  taskList: document.getElementById("taskList"),
  empty: document.getElementById("empty"),
  seedBtn: document.getElementById("seedBtn"),
  seedBtnFoot: document.getElementById("seedBtnFoot"),
  status: document.getElementById("ledgerStatus"),
  soulCount: document.getElementById("soulCount"),
  buryCount: document.getElementById("buryCount"),
  hauntMeter: document.getElementById("hauntMeter"),
  hauntCaption: document.getElementById("hauntCaption"),
  legendList: document.getElementById("legendList"),
  whisper: document.getElementById("whisper"),
  resetBtn: document.getElementById("resetBtn"),
  toasts: document.getElementById("toasts"),
  dustCanvas: document.getElementById("dust"),
};

const REDUCED = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

let state = load();
const audio = new HauntAudio();
const dust = new Dust(refs.dustCanvas);
let whisperTimer = null;
let whisperIndex = 0;
let resetArmed = false;

/* ── the ledger ───────────────────────────────────────────────────────── */

function refresh({ saveState = true } = {}) {
  const now = Date.now();
  renderTasks(refs.taskList, state.tasks, now);
  const level = renderHouse(refs, state, now);
  audio.setLevel(level);
  dust.setLevel(level);
  document.body.classList.toggle("is-dawn", state.tasks.length === 0 && state.souls > 0);
  if (saveState) save(state);
}

function touchTask(task) {
  task.lastTouchedAt = Date.now();
  task.winds = 0;
}

function addTask(text, { nights = 0, silent = false } = {}) {
  const now = Date.now();
  const task = {
    id: makeId(),
    text: text.slice(0, 140),
    createdAt: now - nights * NIGHT_MS,
    lastTouchedAt: now - nights * NIGHT_MS,
    winds: 0,
  };
  state.tasks.unshift(task);
  if (!silent) audio.rustle();
  refresh();
  return task;
}

function exorciseTask(id) {
  const element = refs.taskList.querySelector(`.task[data-id="${CSS.escape(id)}"]`);
  const task = state.tasks.find((t) => t.id === id);
  if (!task) return;

  if (element) {
    element.classList.add("is-exorcising");
    const rect = element.getBoundingClientRect();
    dust.burst(rect.left + Math.min(rect.width * 0.5, 340), rect.top + rect.height * 0.5, 54);
  }
  audio.exorcism();

  const settle = () => {
    state.tasks = state.tasks.filter((t) => t.id !== id);
    state.souls += 1;
    refresh();
    toast(refs.toasts, `One soul released — “${task.text}” is free.`, {
      actionLabel: "undo",
      onAction: () => {
        state.tasks.unshift(task);
        state.souls = Math.max(0, state.souls - 1);
        refresh();
      },
    });
  };

  if (REDUCED) settle();
  else window.setTimeout(settle, 640);
}

function buryTask(id) {
  const task = state.tasks.find((t) => t.id === id);
  if (!task) return;
  state.tasks = state.tasks.filter((t) => t.id !== id);
  state.burials += 1;
  audio.bury();
  refresh();
  toast(refs.toasts, "Buried. It will not stay buried.", {
    actionLabel: "undo",
    onAction: () => {
      state.tasks.unshift(task);
      state.burials = Math.max(0, state.burials - 1);
      refresh();
    },
    timeout: 5000,
  });
}

function windTheClock() {
  const before = new Map(state.tasks.map((t) => [t.id, levelFor(t).id]));
  state.winds += 1;
  for (const task of state.tasks) task.winds = (task.winds || 0) + 1;
  refresh();

  if (!REDUCED) {
    document.body.classList.add("house-shudder");
    window.setTimeout(() => document.body.classList.remove("house-shudder"), 640);
  }
  audio.nightFall();

  let stirred = 0;
  for (const task of state.tasks) {
    if (levelFor(task).id > (before.get(task.id) ?? 0)) stirred += 1;
  }
  const message = state.tasks.length === 0
    ? "A night passes over an empty house."
    : stirred > 0
      ? `A night passes. ${stirred} ${stirred === 1 ? "task" : "tasks"} stir.`
      : "A night passes. Nothing changes. Nothing ever does.";
  toast(refs.toasts, message, { timeout: 4200 });
}

const SEEDS = [
  { text: "Email the invoice to Haneul Studio", nights: 11 },
  { text: "Call the plumber back about the boiler", nights: 6 },
  { text: "Learn 12 sign-language phrases", nights: 2 },
];

function summonHaunt() {
  const existing = new Set(state.tasks.map((t) => t.text));
  const added = SEEDS.filter((seed) => !existing.has(seed.text));
  if (!added.length) {
    toast(refs.toasts, "Those souls are already in the ledger.", { timeout: 3800 });
    return;
  }
  for (const seed of added) addTask(seed.text, { nights: seed.nights, silent: true });
  audio.wail();
  toast(refs.toasts, `${added.length} abandoned ${added.length === 1 ? "task has" : "tasks have"} moved in.`, {
    timeout: 4600,
  });
}

function burnLedger() {
  if (!resetArmed) {
    resetArmed = true;
    refs.resetBtn.textContent = "sure? burn it";
    window.setTimeout(() => {
      resetArmed = false;
      refs.resetBtn.textContent = "burn the ledger";
    }, 4000);
    return;
  }
  resetArmed = false;
  refs.resetBtn.textContent = "burn the ledger";
  clear();
  state = newState();
  refresh();
  toast(refs.toasts, "The ledger is ash. They will find new paper.", { timeout: 4200 });
}

/* ── whispers ─────────────────────────────────────────────────────────── */

const IDLE_WHISPERS = [
  "Write something down. I dare you.",
  "The house is patient. You are not.",
  "Nothing on the list is heavier than the list.",
];

function rotateWhisper() {
  const level = houseLevel(state.tasks);
  whisperIndex += 1;
  let line;
  if (state.tasks.length === 0) {
    line = IDLE_WHISPERS[whisperIndex % IDLE_WHISPERS.length];
  } else if (level === 0) {
    line = whisperFor(0, whisperIndex) || IDLE_WHISPERS[whisperIndex % IDLE_WHISPERS.length];
  } else {
    line = whisperFor(level, whisperIndex);
  }
  setWhisper(refs.whisper, line);
}

function startWhispers() {
  if (whisperTimer) window.clearInterval(whisperTimer);
  whisperTimer = window.setInterval(rotateWhisper, 11000);
}

/* ── the gateway ──────────────────────────────────────────────────────── */

let entered = false;

function enterHouse() {
  if (entered) return;
  entered = true;
  refs.gate.classList.add("is-leaving");
  window.setTimeout(() => {
    refs.gate.hidden = true;
    refs.app.hidden = false;
    refs.taskInput.focus({ preventScroll: true });
  }, REDUCED ? 0 : 820);

  dust.start();
  refresh();
  startWhispers();
  setWhisper(refs.whisper, state.tasks.length ? whisperFor(houseLevel(state.tasks), 0) : IDLE_WHISPERS[0], false);
}

async function lightCandle() {
  refs.lightBtn.disabled = true;
  const ok = await audio.unlock();
  audio.setMuted(state.muted);

  if (!ok) {
    refs.lightBtn.disabled = false;
    refs.gateNote.hidden = false;
    return;
  }
  enterHouse();
}

/* ── boot ─────────────────────────────────────────────────────────────── */

function boot() {
  buildLegend(refs.legendList);
  buildMeter(refs.hauntMeter);
  audio.setMuted(state.muted);
  refs.soundBtn.setAttribute("aria-pressed", String(!state.muted));
  refs.soundLabel.textContent = state.muted ? "sound off" : "sound on";

  refs.lightBtn.addEventListener("click", lightCandle);
  refs.enterBtn.addEventListener("click", enterHouse);

  refs.addForm.addEventListener("submit", (event) => {
    event.preventDefault();
    const text = refs.taskInput.value.trim();
    if (!text) {
      refs.taskInput.focus();
      toast(refs.toasts, "You have to name it first.", { timeout: 2600 });
      return;
    }
    addTask(text);
    refs.taskInput.value = "";
    toast(refs.toasts, `“${text}” is in the ledger. It already knows where you live.`, { timeout: 4200 });
  });

  refs.taskList.addEventListener("click", (event) => {
    const button = event.target.closest("[data-action]");
    if (!button) return;
    const item = button.closest(".task");
    if (!item) return;
    if (button.dataset.action === "exorcise") exorciseTask(item.dataset.id);
    if (button.dataset.action === "bury") buryTask(item.dataset.id);
  });

  refs.windBtn.addEventListener("click", windTheClock);

  refs.soundBtn.addEventListener("click", () => {
    state.muted = !state.muted;
    audio.setMuted(state.muted);
    refs.soundBtn.setAttribute("aria-pressed", String(!state.muted));
    refs.soundLabel.textContent = state.muted ? "sound off" : "sound on";
    save(state);
  });

  refs.seedBtn.addEventListener("click", summonHaunt);
  refs.seedBtnFoot.addEventListener("click", summonHaunt);
  refs.resetBtn.addEventListener("click", burnLedger);

  document.addEventListener("keydown", (event) => {
    if (event.key === "/" && document.activeElement !== refs.taskInput && !refs.app.hidden) {
      event.preventDefault();
      refs.taskInput.focus();
    }
    if (event.key === "Escape" && document.activeElement === refs.taskInput) {
      refs.taskInput.value = "";
      refs.taskInput.blur();
    }
  });

  document.addEventListener("visibilitychange", () => {
    if (document.hidden) audio.suspend();
    else audio.resume();
  });

  // tasks age while the tab is open
  window.setInterval(() => {
    if (!refs.app.hidden) refresh();
  }, 60000);

  refresh();
}

boot();
