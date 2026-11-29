---
inclusion: always
---

# Structure — GHOSTED

```
/
├── index.html                 the whole screen: gateway, ledger, séance report
├── assets/
│   ├── css/
│   │   ├── base.css           tokens, reset, atmosphere, candle, buttons, keyframes
│   │   ├── app.css            layout, ledger, task cards, report, toasts, responsive
│   │   └── haunts.css         the five haunt levels (the centre of the costume)
│   ├── js/
│   │   ├── haunts.js          LEVELS, night maths, copy — the contract
│   │   ├── storage.js         localStorage load/save/sanitise
│   │   ├── ui.js              rendering, toasts, whispers (no state, no audio)
│   │   ├── audio.js           synthesised ambience and one-shots
│   │   ├── particles.js       canvas dust and ash bursts
│   │   └── main.js            wiring: events, actions, gateway, timers
│   └── img/favicon.svg
├── .kiro/
│   ├── steering/              product, tech, structure, haunt contract, review checklist
│   ├── specs/ghosted-mvp/     requirements → design → tasks
│   └── hooks/                 save-time guards and session orientation
├── tools/
│   ├── check-haunt-parity.py  are all five levels in sync across js/css/audio?
│   └── check-a11y.py          labels, live region, id wiring, imports
├── tests/test-haunts.py       level maths and generated properties
└── docs/
    ├── KIRO_USAGE.md          the Kiro write-up (submission requirement)
    └── DEMO_SCRIPT.md         3-minute shot list for the video
```

## Responsibilities (keep these seams)

- `haunts.js` owns **what a level is**. It knows nothing about the DOM.
- `haunts.css` owns **what a level looks like**, keyed by
  `.task[data-haunt="n"]` and `body[data-haunt="n"]`.
- `ui.js` owns **markup and copy placement**. It receives state, returns DOM,
  and never reads storage or plays sound.
- `audio.js` owns **sound**, keyed by the same level ids.
- `main.js` owns **decisions**: add, exorcise, bury, wind the clock, reset.

## Adding or changing a haunt level

1. Edit `LEVELS` in `assets/js/haunts.js` (id, `minNights`, name, colours,
   whispers, `HOUSE_LINES` caption).
2. Add matching `.task[data-haunt="n"]` rules in `assets/css/haunts.css`; add a
   `body[data-haunt="n"]` rule if the room itself should react.
3. Adjust audio layers in `audio.js#setLevel` only if the new level needs it.
4. Run `python3 tools/check-haunt-parity.py` — it fails on any drift.
5. Update the ladder table in `README.md` and the design doc.

## Naming

- CSS: BEM-ish (`block__element--modifier`), state via `.is-*` classes.
- JS: camelCase functions, `UPPER_SNAKE` constants, `dataset.haunt` for levels.
- Python tools: kebab-case filenames, exit code 1 on failure (Kiro hooks surface
  that as a failed hook).
