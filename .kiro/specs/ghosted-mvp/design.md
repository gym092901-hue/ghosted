# Design — GHOSTED MVP

## 1. Overview

GHOSTED is a static single-page application: one HTML file, three stylesheets,
six ES modules, zero dependencies, zero build. The app is a to-do list whose
presentation is a pure function of *time since last contact*, which makes the
"haunting" deterministic, testable and impossible to fake.

```
                 ┌───────────────────────────────────────────────┐
   localStorage  │ storage.js   load / save / sanitise           │
        ▲        └───────────────────────┬───────────────────────┘
        │                                │ state
        │        ┌───────────────────────▼───────────────────────┐
        └────────┤ main.js   actions: add · exorcise · bury ·   │
                 │           wind · summon · reset · timers      │
                 └───┬───────────┬───────────┬───────────┬───────┘
                     │           │           │           │
             ┌───────▼──┐ ┌──────▼─────┐ ┌───▼──────┐ ┌──▼────────┐
             │ haunts.js│ │  ui.js     │ │ audio.js │ │particles.js│
             │ LEVELS   │ │ render/t   │ │ 5 layers │ │ dust, ash │
             │ night math│ │ oats       │ │ one-shots│ │           │
             └───────┬──┘ └──────┬─────┘ └───┬──────┘ └──┬────────┘
                     │           │           │           │
                     └───────────┴─────┬─────┴───────────┘
                                       ▼
                         DOM + CSS (haunts.css keyed by data-haunt)
```

## 2. Data model

```js
{
  version: 1,
  startedAt: 1793...,          // ms epoch, first visit
  tasks: [{
    id: "uuid",                // crypto.randomUUID with fallback
    text: "Call the plumber",  // ≤ 140 chars
    createdAt: 1793...,        // never mutated
    lastTouchedAt: 1793...,    // reset when a task is edited/completed
    winds: 0                   // nights forced by "wind the clock"
  }],
  souls: 0,                    // tasks completed
  burials: 0,                  // tasks deleted without completing
  winds: 0,                    // nights forced globally (night counter)
  muted: false
}
```

Storage key: `ghosted.v1`. Loading sanitises everything: non-object state
becomes a fresh state, malformed tasks are dropped, counters are floored at
zero, unknown fields are ignored. A `version` field exists so a future migration
can branch instead of guessing.

## 3. The level algorithm

```js
nights = max(0, floor((now - lastTouchedAt) / 86_400_000)) + max(0, winds)
level  = last(L) in LEVELS where nights >= L.minNights
```

`LEVELS = [dormant 0, restless 1, stirring 3, possessed 6, vengeful 10]`.
`houseLevel(tasks)` is the maximum level present; `body[data-haunt]` carries it
so the room itself can react.

Properties that must hold (and are tested):

- monotonicity — more nights never lowers the level;
- additivity — forcing *k* nights adds exactly *k* to `nights`;
- boundedness — any non-negative night count maps into 0…4;
- clock skew — a timestamp in the future yields 0, not a negative level.

## 4. Rendering

`ui.js` is a pure renderer with keyed reconciliation:

1. Read existing `<li class="task" data-id>` children into a map.
2. For each task: create the element if new (SVG cobweb, ghost, scratches, eyes,
   fog, glitch layers), update text/whisper/stage/age, stamp
   `data-haunt="0..4"`.
3. Re-append in order (moving a node does not restart its CSS animation).
4. Remove leftovers.

No diffing library, no virtual DOM; the list is small and the DOM is the model's
mirror. User text always goes through `textNode`, never `innerHTML`.

## 5. Audio design

One `AudioContext`, created on the "Light the candle" gesture, with a limiter
before the destination and a generated convolution reverb (noise with an
exponential tail).

| Layer | Source | Enters at |
| --- | --- | --- |
| drone | 3 detuned sines → lowpass 260 Hz | always |
| wind | looping noise → bandpass, LFO 0.06 Hz | always |
| presence | triangle 110 Hz | level ≥ 2 |
| dissonance | sines 233 + 247 Hz → bandpass | level ≥ 3 |
| shimmer | noise → highpass 4.2 kHz, tremolo | level ≥ 4 |
| heartbeat | scheduled 58→32 Hz thumps | level ≥ 2 |

One-shots: rustle (new task), nightfall (wind the clock), exorcism (bell triad +
descending wail), bury (low thud), random creak/wail every ~9 s with probability
scaled by level. Gains ramp exponentially; mute ramps to silence in 0.6 s and
cancels scheduled randomness. `visibilitychange` suspends the context.

## 6. Interaction sequences

### 6.1 Entering

```mermaid
sequenceDiagram
  participant V as Visitor
  participant D as DOM
  participant A as audio.js
  V->>D: click "Light the candle"
  D->>A: unlock()
  A-->>D: ok | false
  alt audio ok
    D->>D: fade gateway, show ledger, focus input
    D->>A: setLevel(houseLevel)
  else audio blocked
    D->>D: show "enter without sound"
  end
```

### 6.2 Completing a task

```mermaid
sequenceDiagram
  participant U as User
  participant M as main.js
  participant P as particles.js
  participant A as audio.js
  U->>M: exorcise(id)
  M->>P: burst(card centre)
  M->>A: exorcism()
  M->>M: add .is-exorcising (burn 640 ms)
  M->>M: remove task, souls+1, save, render
  M-->>U: toast + undo (6 s)
```

## 7. State transitions of a card

```mermaid
stateDiagram-v2
  [*] --> Dormant: add task
  Dormant --> Restless: 1 night
  Restless --> Stirring: 3 nights
  Stirring --> Possessed: 6 nights
  Possessed --> Vengeful: 10 nights
  Vengeful --> [*]: exorcise (soul released)
  Dormant --> [*]: bury (buried alive)
```

Levels only ever rise on their own; the only ways down are completing the task
(removed) or editing it (out of scope for the MVP, `lastTouchedAt` is reset when
a task is re-added).

## 8. Error handling

| Failure | Behaviour |
| --- | --- |
| `localStorage` throws (private mode, quota) | catch, continue in memory, save is a no-op |
| corrupt JSON | catch, start from `newState()` |
| Web Audio unsupported | gateway shows the silent-entry path, all UI still works |
| audio context suspended by the browser | resume on next gesture; ambient loops no-op |
| missing element id | `tools/check-a11y.py` fails the build before this can ship |
| fonts blocked | `font-family` stack falls back to Georgia / Courier New |

## 9. Testing strategy

**Deterministic unit checks** (`tests/test-haunts.py`) run the real
`haunts.js` in QuickJS and assert nine threshold cases, ageing cases, house-level
aggregation, copy tables and the night counter.

**Generated properties** — the same file generates 400 random night pairs to
prove monotonicity, 200 random wind additions to prove additivity, and sweeps
0…299 to prove the level is always within 0…4. This is the property-based part
of the suite: it asserts laws rather than examples, so a refactor that "fixes"
one threshold cannot silently break the ladder.

**Structural guards** (`tools/check-haunt-parity.py`) prove the five levels are
present in JS, CSS (card *and* body), UI and audio. This is the class of bug that
a type checker would catch in a bigger app — here a script plus a Kiro hook
does it on every save.

**Accessibility guard** (`tools/check-a11y.py`) parses `index.html` and proves
labels, one live region, no inline handlers, and that every `getElementById` in
`main.js` resolves.

**Manual matrix** — the review checklist in `.kiro/steering/review-checklist.md`
covers desktop, 375 px, keyboard-only, reduced motion, muted, offline and a
cold storage reset.

**DOM smoke test** (`tests/test-dom-smoke.py`) — the six modules are concatenated,
run in QuickJS against a ~150-line DOM shim and driven through the real event
handlers: boot, add, five levels via wind, exorcise, undo, bury, summon, burn,
mute. 44 assertions, no browser, about half a second. It found the one real bug
of the build — a card appended twice on creation, invisible in a browser but
wrong in the renderer.

## 10. Accessibility

- Semantic landmarks (`header`, `main`, `section`, `aside`, `footer`), one `h1`.
- Every icon-only control carries an `aria-label` naming its task.
- A polite live region reports the ledger summary after every change.
- The haunt meter is `role="img"` with a sentence as its accessible name.
- Focus is visible (2 px ember ring, 3 px offset) and never trapped.
- `prefers-reduced-motion: reduce` disables every keyframe and the dust motion,
  and the exorcism completes without waiting for the burn animation.
- Colour is never the only carrier of state: the stage name and the night count
  are always in text.

## 11. Performance

- One `requestAnimationFrame` loop, capped at 40–140 particles depending on
  level; `dt` clamped to 50 ms so a backgrounded tab cannot explode.
- CSS animations only on `transform`, `opacity`, `box-shadow`, `filter`.
- Audio nodes are built once; level changes are gain ramps, not new graphs.
- Total payload: ~90 KB of text assets (fonts excluded).

## 12. Deployment

GitHub Pages, branch `main`, root. No build, no environment variables, no
secrets. `index.html` is the entry point; relative asset paths mean the site
works under a repository subpath (`/ghosted/`) without configuration.
