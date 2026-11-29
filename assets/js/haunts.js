/**
 * GHOSTED — the haunting contract.
 *
 * A task's haunt level is a pure function of how many nights it has been
 * neglected. Everything else (CSS in haunts.css, audio layers in audio.js,
 * copy in the UI) keys off these five ids, so the numbers here are the
 * single source of truth.
 *
 * Level contract (kept in sync by tools/check-haunt-parity.py):
 *   0 DORMANT   0 nights      just written
 *   1 RESTLESS  1–2 nights    the paper moves
 *   2 STIRRING  3–5 nights    something is behind the text
 *   3 POSSESSED 6–9 nights    it has opinions
 *   4 VENGEFUL  10+ nights    it remembers you
 */

export const NIGHT_MS = 24 * 60 * 60 * 1000;

export const LEVELS = Object.freeze([
  Object.freeze({
    id: 0,
    key: "dormant",
    name: "DORMANT",
    minNights: 0,
    blurb: "the house is asleep",
    color: "#6f685e",
    segA: "#2b2622",
    segB: "#171412",
    glow: "rgba(236,229,211,0.12)",
    whispers: [],
  }),
  Object.freeze({
    id: 1,
    key: "restless",
    name: "RESTLESS",
    minNights: 1,
    blurb: "something moved in the margin",
    color: "#9aa08f",
    segA: "#4d5c58",
    segB: "#2c3733",
    glow: "rgba(143,227,192,0.35)",
    whispers: [
      "Something moved in the margin.",
      "The paper is warm where you left it.",
      "I heard you close the notebook.",
    ],
  }),
  Object.freeze({
    id: 2,
    key: "stirring",
    name: "STIRRING",
    minNights: 3,
    blurb: "it is reading over your shoulder",
    color: "#c9a86b",
    segA: "#8a6a2e",
    segB: "#4a3818",
    glow: "rgba(201,168,107,0.45)",
    whispers: [
      "You wrote me down. I am still here.",
      "I have been practising your handwriting.",
      "Nobody came. I waited anyway.",
    ],
  }),
  Object.freeze({
    id: 3,
    key: "possessed",
    name: "POSSESSED",
    minNights: 6,
    blurb: "it knows the hour you go quiet",
    color: "#d4713f",
    segA: "#b04a20",
    segB: "#5c1f10",
    glow: "rgba(212,113,63,0.55)",
    whispers: [
      "I know the hour you go quiet.",
      "You rewrote me once. I let you.",
      "Say my name out loud. I dare you.",
    ],
  }),
  Object.freeze({
    id: 4,
    key: "vengeful",
    name: "VENGEFUL",
    minNights: 10,
    blurb: "it remembers you",
    color: "#ff5a52",
    segA: "#c01820",
    segB: "#5d0308",
    glow: "rgba(255,60,60,0.65)",
    whispers: [
      "IT REMEMBERS YOU.",
      "I HAVE BEEN WAITING INSIDE THE WALLS.",
      "EVERY NIGHT YOU DO NOT ANSWER, I LEARN SOMETHING NEW.",
    ],
  }),
]);

export const MAX_LEVEL = LEVELS.length - 1;

/** The five report captions, in order, used above the haunt meter. */
export const HOUSE_LINES = Object.freeze({
  empty: "The house is quiet. For now.",
  0: "DORMANT — nothing is waiting for you",
  1: "RESTLESS — one or two things have started to move",
  2: "STIRRING — the paper will not stay flat",
  3: "POSSESSED — the walls are learning your schedule",
  4: "VENGEFUL — something is standing behind you",
});

/**
 * Nights a task has been neglected: real elapsed nights since anyone last
 * touched it, plus any nights forced by "wind the clock" (so a demo does not
 * have to wait ten days for a ghost to fully materialise).
 */
export function nightsOf(task, now = Date.now()) {
  const last = Number.isFinite(task.lastTouchedAt) ? task.lastTouchedAt : now;
  const real = Math.max(0, Math.floor((now - last) / NIGHT_MS));
  return real + Math.max(0, Math.floor(task.winds || 0));
}

/** Level id (0–4) for a number of neglected nights. */
export function levelIdForNights(nights) {
  let id = 0;
  for (const level of LEVELS) {
    if (nights >= level.minNights) id = level.id;
  }
  return id;
}

export function levelFor(task, now = Date.now()) {
  return LEVELS[levelIdForNights(nightsOf(task, now))];
}

/** Highest level among a list of tasks (0 when the ledger is empty). */
export function houseLevel(tasks, now = Date.now()) {
  let max = 0;
  for (const task of tasks) {
    const id = levelIdForNights(nightsOf(task, now));
    if (id > max) max = id;
  }
  return max;
}

/** Deterministic whisper pick so re-renders do not reshuffle constantly. */
export function whisperFor(level, salt = 0) {
  const lines = LEVELS[level]?.whispers ?? [];
  if (!lines.length) return "";
  return lines[Math.abs(salt) % lines.length];
}

export function formatNights(n) {
  if (n <= 0) return "tonight";
  return n === 1 ? "1 night" : `${n} nights`;
}

/** The night the clock is on: last night the ledger was touched, plus winds. */
export function nightCount(state, now = Date.now()) {
  const start = Number.isFinite(state.startedAt) ? state.startedAt : now;
  const days = Math.max(0, Math.floor((now - start) / NIGHT_MS));
  return 1 + days + Math.max(0, state.winds || 0);
}
