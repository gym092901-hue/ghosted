/**
 * GHOSTED — what the house looks like.
 * Pure rendering: takes state in, puts DOM out. No storage, no audio.
 */

import {
  LEVELS,
  HOUSE_LINES,
  nightsOf,
  levelIdForNights,
  levelFor,
  houseLevel,
  whisperFor,
  formatNights,
} from "./haunts.js";

const WEB_SVG = `
<svg class="task__web task__web--tl" viewBox="0 0 100 100" aria-hidden="true">
  <g fill="none" stroke="currentColor" stroke-width="1.1" stroke-linecap="round">
    <path d="M1 1 L99 0" /><path d="M1 1 L62 78" /><path d="M1 1 L0 99" />
    <path d="M18 3 Q 17 14 26 22" /><path d="M34 4 Q 32 20 42 30" /><path d="M52 5 Q 50 26 60 38" />
    <path d="M4 20 Q 16 19 24 27" /><path d="M5 36 Q 21 34 32 44" /><path d="M6 54 Q 24 52 36 62" />
  </g>
</svg>`;

const WEB_SVG_BR = `
<svg class="task__web task__web--br" viewBox="0 0 100 100" aria-hidden="true">
  <g fill="none" stroke="currentColor" stroke-width="1.1" stroke-linecap="round">
    <path d="M1 1 L99 0" /><path d="M1 1 L62 78" /><path d="M1 1 L0 99" />
    <path d="M18 3 Q 17 14 26 22" /><path d="M34 4 Q 32 20 42 30" />
  </g>
</svg>`;

const GHOST_SVG = `
<svg class="task__ghost" viewBox="0 0 74 84" aria-hidden="true">
  <path fill="currentColor" d="M37 4c16 0 27 12 27 28v33l-9-7-8 7-10-7-9 7-8-7-6 7V32C14 16 21 4 37 4z" opacity="0.85"/>
  <circle cx="28" cy="34" r="3.6" fill="#0a0709" />
  <circle cx="47" cy="34" r="3.6" fill="#0a0709" />
  <ellipse cx="37" cy="48" rx="4" ry="3" fill="#0a0709" opacity="0.75" />
</svg>`;

const SCRATCH_SVG = `
<svg class="task__scratch" viewBox="0 0 300 30" preserveAspectRatio="none" aria-hidden="true">
  <g fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round">
    <path d="M2 22 C 40 18, 80 26, 120 16 C 160 8, 200 24, 240 14 C 265 9, 285 18, 298 12" />
    <path d="M8 28 C 50 24, 92 30, 132 22 C 176 14, 214 28, 258 20" />
    <path d="M14 12 C 60 8, 108 16, 150 10 C 194 4, 238 14, 286 6" />
  </g>
</svg>`;

function node(tag, className, text) {
  const element = document.createElement(tag);
  if (className) element.className = className;
  if (text != null) element.textContent = text;
  return element;
}

/* ── static furniture ─────────────────────────────────────────────────── */

export function buildLegend(list) {
  list.textContent = "";
  for (const level of LEVELS) {
    const item = node("li", "legend__item");
    const dot = node("span", "legend__dot");
    dot.style.setProperty("--dot", level.color);
    const name = node("span", "", level.name);
    const nights = node(
      "span",
      "legend__nights",
      level.id === 0 ? "today" : level.id === LEVELS.length - 1 ? `${level.minNights}+ nights` : `${level.minNights}+`
    );
    item.append(dot, name, nights);
    list.appendChild(item);
  }
}

export function buildMeter(meter) {
  meter.textContent = "";
  for (const level of LEVELS) {
    const seg = node("span", "haunt__seg");
    seg.style.setProperty("--seg-a", level.segA);
    seg.style.setProperty("--seg-b", level.segB);
    seg.style.setProperty("--seg-glow", level.glow);
    seg.dataset.seg = String(level.id);
    meter.appendChild(seg);
  }
}

/* ── task cards ───────────────────────────────────────────────────────── */

function createTaskEl(task) {
  const item = node("li", "task");
  item.dataset.id = task.id;

  const paper = node("div", "task__paper");
  paper.insertAdjacentHTML("afterbegin", WEB_SVG);
  paper.insertAdjacentHTML("beforeend", WEB_SVG_BR);
  paper.insertAdjacentHTML("beforeend", GHOST_SVG);
  paper.insertAdjacentHTML("beforeend", SCRATCH_SVG);

  const eyes = node("div", "task__eyes");
  eyes.setAttribute("aria-hidden", "true");
  eyes.append(node("span"), node("span"));

  const fog = node("div", "task__fog");
  fog.setAttribute("aria-hidden", "true");
  const glitch = node("div", "task__glitch");
  glitch.setAttribute("aria-hidden", "true");

  const body = node("div", "task__body");
  const text = node("p", "task__text");
  const whisper = node("p", "task__whisper");
  const meta = node("p", "task__meta");
  const stage = node("span", "task__stage");
  const sep = node("span", "task__sep", "·");
  const age = node("span", "task__age");
  meta.append(stage, sep, age);
  body.append(text, whisper, meta);

  const actions = node("div", "task__actions");
  const exorcise = node("button", "task__exorcise", "Exorcise");
  exorcise.type = "button";
  exorcise.dataset.action = "exorcise";
  const bury = node("button", "task__bury", "✕");
  bury.type = "button";
  bury.dataset.action = "bury";
  bury.setAttribute("aria-label", "Bury this task without finishing it");
  bury.title = "Bury it (the house will remember)";
  actions.append(exorcise, bury);

  paper.prepend(fog);
  paper.prepend(glitch);
  paper.append(eyes);
  paper.append(body, actions);
  item.appendChild(paper);
  return item;
}

function updateTaskEl(element, task, now, index) {
  const nights = nightsOf(task, now);
  const level = levelFor(task, now);
  element.dataset.haunt = String(level.id);
  element.style.setProperty("--stage-color", level.color);

  const text = element.querySelector(".task__text");
  if (text.textContent !== task.text) text.textContent = task.text;

  const whisper = element.querySelector(".task__whisper");
  whisper.textContent = whisperFor(level.id, index + task.text.length);

  element.querySelector(".task__stage").textContent = level.name;
  element.querySelector(".task__age").textContent = formatNights(nights);

  const paper = element.querySelector(".task__paper");
  paper.title = `${level.name} — ${level.blurb}`;

  const exorcise = element.querySelector('[data-action="exorcise"]');
  exorcise.setAttribute("aria-label", `Exorcise: ${task.text}`);
  exorcise.dataset.nights = String(nights);

  const bury = element.querySelector('[data-action="bury"]');
  bury.setAttribute("aria-label", `Bury: ${task.text}`);
}

/* ── full render ──────────────────────────────────────────────────────── */

export function renderTasks(container, tasks, now) {
  const existing = new Map();
  for (const child of container.children) existing.set(child.dataset.id, child);

  tasks.forEach((task, index) => {
    let element = existing.get(task.id);
    if (!element) {
      element = createTaskEl(task);
      existing.delete(task.id);
      container.appendChild(element);
    } else {
      existing.delete(task.id);
    }
    updateTaskEl(element, task, now, index);
    container.appendChild(element);
  });

  for (const stale of existing.values()) stale.remove();
}

export function renderHouse(refs, state, now) {
  const level = houseLevel(state.tasks, now);
  document.body.dataset.haunt = String(level);
  document.body.style.setProperty("--house-level", String(level));

  // the candle burns down as the house gets angrier
  const burn = 1 - level * 0.11;
  document.querySelectorAll(".candle").forEach((candle) => {
    candle.style.setProperty("--burn-left", String(Math.max(0.35, burn)));
  });

  // report numbers
  refs.soulCount.textContent = String(state.souls);
  refs.buryCount.textContent = `${state.burials} buried alive`;

  // meter
  const segments = refs.hauntMeter.querySelectorAll(".haunt__seg");
  segments.forEach((seg) => {
    seg.classList.toggle("is-lit", Number(seg.dataset.seg) <= level);
  });
  refs.hauntMeter.setAttribute("aria-label", `Haunt level: ${LEVELS[level].name}, ${LEVELS[level].blurb}`);

  const caption = state.tasks.length === 0 ? HOUSE_LINES.empty : HOUSE_LINES[level];
  refs.hauntCaption.textContent = caption;
  refs.hauntCaption.style.setProperty("--stage-color", LEVELS[level].color);

  refs.nightNum.textContent = String(nightNumber(state, now));

  // status line
  if (state.tasks.length === 0) {
    refs.status.textContent = "The ledger is empty. Nothing is waiting for you. Yet.";
  } else {
    const counts = new Map();
    for (const task of state.tasks) {
      const id = levelIdForNights(nightsOf(task, now));
      counts.set(id, (counts.get(id) || 0) + 1);
    }
    const parts = LEVELS.filter((l) => counts.has(l.id) && l.id > 0).map(
      (l) => `${counts.get(l.id)} ${l.name.toLowerCase()}`
    );
    const total = `${state.tasks.length} ${state.tasks.length === 1 ? "task" : "tasks"} in the ledger`;
    refs.status.textContent = parts.length ? `${total} — ${parts.join(" · ")}` : `${total} — all dormant`;
  }

  refs.empty.hidden = state.tasks.length > 0;
  return level;
}

function nightNumber(state, now) {
  const day = 24 * 60 * 60 * 1000;
  const start = Number.isFinite(state.startedAt) ? state.startedAt : now;
  const days = Math.max(0, Math.floor((now - start) / day));
  return 1 + days + Math.max(0, state.winds || 0);
}

/* ── the whisper in the report ────────────────────────────────────────── */

export function setWhisper(element, text, animate = true) {
  const para = element.querySelector("p") || element;
  if (!text) return;
  if (!animate) {
    para.textContent = `“${text}”`;
    return;
  }
  para.classList.add("is-changing");
  window.setTimeout(() => {
    para.textContent = `“${text}”`;
    para.classList.remove("is-changing");
  }, 320);
}

/* ── toasts ───────────────────────────────────────────────────────────── */

export function toast(container, message, options = {}) {
  const { actionLabel = "", onAction = null, timeout = 6000 } = options;
  const element = node("div", "toast");
  element.append(node("span", "", message));

  let timer = null;

  const dismiss = () => {
    if (timer) window.clearTimeout(timer);
    element.classList.add("is-out");
    window.setTimeout(() => element.remove(), 420);
  };

  if (actionLabel && onAction) {
    const button = node("button", "toast__undo", actionLabel);
    button.type = "button";
    button.addEventListener("click", () => {
      onAction();
      dismiss();
    });
    element.appendChild(button);
  }

  container.appendChild(element);
  timer = window.setTimeout(dismiss, timeout);
  return { element, dismiss };
}
