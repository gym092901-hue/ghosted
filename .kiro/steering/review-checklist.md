---
inclusion: manual
---

# Pre-commit review checklist

Run this whenever I type `#review-checklist` or `/review-checklist` before a
commit or a deploy.

## The house

- [ ] `python3 tools/check-haunt-parity.py` passes.
- [ ] `python3 tools/check-a11y.py` passes.
- [ ] `python3 tests/test-haunts.py` passes.
- [ ] `python3 tests/test-dom-smoke.py` passes (44 checks, no browser).
- [ ] `git status` shows nothing under `.kiro/` heading for deletion, and
      `.gitignore` still does **not** contain `.kiro`.

## In the browser

- [ ] Cold load with no `localStorage`: gateway appears, candle lights, ledger
      opens within one second.
- [ ] Add a task with Enter and with the button. Empty submit says something.
- [ ] Complete a task: burn animation, ash burst, souls +1, undo works.
- [ ] Bury a task: burials +1, undo works, no soul released.
- [ ] Wind the clock three times: cards escalate, house darkens, sounds change.
- [ ] Reload: everything persists, levels recomputed from real time.
- [ ] Mute: silence everywhere, no console error, UI still responsive.
- [ ] Tab-only: reach add, exorcise, bury, wind, mute, reset.
- [ ] `prefers-reduced-motion: reduce`: no shaking, no drifting, all text
      readable.
- [ ] 375 px wide: single column, no horizontal scroll, buttons tappable.
- [ ] Console: no errors, no failed requests except the font CDN when offline.

## Before submission

- [ ] README ladder matches `LEVELS` exactly.
- [ ] Live URL opens in a private window with no sign-in.
- [ ] Screenshots regenerated if the UI changed.
- [ ] Demo script timings still fit under three minutes.
