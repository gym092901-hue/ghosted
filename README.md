# 🎃 GHOSTED

**A to-do list that haunts you.**

Nothing you put off is ever really forgotten. It waits in the dark, it grows a
cobweb, it learns your handwriting — and eventually it starts talking back.
Finish a task and the ghost is released. Bury it, and the house remembers.

Built for **Kiroween 2026** — **Costume Contest** category.

[**▶ Open the house**](https://gym092901-hue.github.io/ghosted/) · MIT licensed · zero dependencies · no build step

![The gateway: one candle, one wordmark, one way in](screenshots/gateway.png)

## Screens

All four were captured from the live URL above at 1920×993, on a fresh ledger.

![RESTLESS — night 2, both tasks have moved into the margin](screenshots/ledger-restless.png)

![VENGEFUL — 12 nights, the house is wide awake](screenshots/ledger-vengeful.png)

![Four stages side by side after "summon a haunt"](screenshots/ledger-stages.png)

*"Summon a haunt" drops three abandoned tasks in at different ages, so the
whole ladder — RESTLESS, POSSESSED, VENGEFUL — can be seen in one screen.*

---

## Why this is a costume, not a skin

Most "spooky" apps put a Halloween background behind a normal form. In GHOSTED
the haunted interface *is* the feature: the app calculates how many nights each
task has been neglected and dresses the card accordingly, so the horror is
**earned by your own behaviour** and legible at a glance.

| Nights waiting | Level | What the card does | What the house does |
| --- | --- | --- | --- |
| 0 | **DORMANT** | clean paper, ruled lines | one candle, quiet drone |
| 1–2 | **RESTLESS** | cobweb in the corner, fog inside the paper, a slow hum | the room darkens one step |
| 3–5 | **STIRRING** | a shape drifts behind the text, a whisper appears | a held note joins the wind |
| 6–9 | **POSSESSED** | blinking eyes, scratches, a breathing red margin | dissonance, a heartbeat |
| 10+ | **VENGEFUL** | glitch, tremble, uppercase scream, red ash | the walls breathe, the candle burns low |

The same five ids drive the CSS (`haunts.css`), the copy (`ui.js`), the audio
layers (`audio.js`) and the report meter — and a checker plus a Kiro hook fail
the build if they ever disagree.

## What you can do

- **Sign a task in blood** — one field, Enter, done. It is a real to-do list.
- **Exorcise** a finished task: the card burns, ash scatters into the air, a bell
  rings and the soul is released. Six-second undo if you exorcised the wrong ghost.
- **Bury** a task you will never do: it disappears, a low thud plays, and the
  ledger remembers that you buried it alive.
- **Wind the clock** — force a night to pass so you can watch a fresh task decay
  through all five stages in ten seconds.
- **Summon three abandoned tasks** to see the whole ladder side by side.
- **Mute the house** — every sound is synthesised at runtime, so silence costs
  nothing and persists.

Progress (tasks, souls, burials, mute) lives in `localStorage`; levels are
recomputed from real elapsed time, so closing the tab for a week is a week of
decay.

## Run it

```bash
git clone https://github.com/gym092901-hue/ghosted.git
cd ghosted
python3 -m http.server 8080
# open http://localhost:8080
```

No install, no build, no environment variables. Any static host works.

## Deployment

The live copy is GitHub Pages, served from the `gh-pages` branch at its root.
`main` stays the development branch; `tools/publish.sh` mirrors it onto
`gh-pages` and prints the URL to check:

```bash
git push origin main          # work as usual
bash tools/publish.sh         # publish what is on main
```

The branch is a plain copy of `main` — no build step, no generated files — so a
fresh clone at either branch runs as-is. The repository root also carries an
empty `.nojekyll`, which keeps Pages from running Jekyll over `assets/`.

## Repository map

```
index.html              the whole screen: gateway, ledger, séance report
assets/css/base.css     tokens, atmosphere, candle, buttons
assets/css/app.css      layout, cards, report, toasts
assets/css/haunts.css   the five haunt levels  ← the costume
assets/js/haunts.js     LEVELS, night maths, copy  ← the contract
assets/js/storage.js    versioned localStorage with sanitising
assets/js/ui.js         keyed rendering, toasts, whispers
assets/js/audio.js      synthesised ambience + one-shots (no audio files)
assets/js/particles.js  canvas dust and ash
assets/js/main.js       actions, events, timers
.kiro/steering/         product, tech, structure, haunt contract, review checklist
.kiro/specs/ghosted-mvp/ requirements → design → tasks
.kiro/hooks/            save-time guards, spec progress, session orientation
tools/                  parity and accessibility checkers
tests/test-haunts.py    level maths, incl. generated properties
tests/test-dom-smoke.py 44 checks driving the real modules without a browser
docs/                   Kiro write-up and the 3-minute demo script
```

## Built with Kiro

The `.kiro` directory is part of the deliverable, not an afterthought:

- **Steering** (`.kiro/steering/`) — four always-on documents and one
  `fileMatch` contract that loads only when a haunt file is opened, plus a
  manual `#review-checklist` command for pre-commit QA.
- **Spec** (`.kiro/specs/ghosted-mvp/`) — requirements in EARS form, a design doc
  with the audio graph and sequence diagrams, and a task list that records how
  the build actually went.
- **Hooks** (`.kiro/hooks/`) — `PostFileSave` hooks run the parity and wiring
  checkers on every save; `PostTaskExec` keeps the spec honest; `SessionStart`
  orients the agent in one paragraph; a `.gitignore` guard protects the one rule
  that can disqualify a submission.

`docs/KIRO_USAGE.md` holds the write-up and the exact commands to reproduce the
workflow.

## Checks

```bash
python3 tools/check-haunt-parity.py   # the five levels agree across js/css/ui/audio
python3 tools/check-a11y.py           # labels, live region, id wiring, imports
python3 tests/test-haunts.py          # 32 checks incl. 3 generated properties
python3 tests/test-dom-smoke.py       # 44 checks driving the real modules (needs quickjs)
```

All four run in about a second and need nothing but Python 3; the last one also
runs the app's event handlers against a 150-line DOM shim instead of a browser.

## Accessibility & privacy

- Keyboard-only usable, visible focus, skip link, labelled controls.
- A polite live region announces ledger changes; the haunt meter has a spoken
  description.
- `prefers-reduced-motion: reduce` removes every animation without removing any
  information — stages, whispers and ages stay as text.
- Tasks never leave the browser: no analytics, no backend, no third-party
  scripts beyond Google Fonts (which degrades to a local serif/mono stack offline).

## License

MIT © 2026 Yeongmyeong Ko — see [LICENSE](LICENSE).
