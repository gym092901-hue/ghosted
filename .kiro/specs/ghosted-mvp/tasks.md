# Implementation Plan — GHOSTED MVP

All tasks below are complete in the committed tree. Keeping them ticked makes the
spec a record of how the build actually went, and re-running the file in Kiro is
safe: every task names the artifact it produced and the check that proves it.

- [x] 1. Project skeleton and hosting shape
  - [x] 1.1 Create the static layout (`index.html`, `assets/css`, `assets/js`, `docs`) with relative paths so GitHub Pages can serve it from a subpath
  - [x] 1.2 Add MIT `LICENSE`, `.gitignore` that explicitly keeps `.kiro/`, and a README stub
  - [x] 1.3 Pin the no-build, no-dependency constraint in `.kiro/steering/tech.md`

- [x] 2. The haunt engine (the spine)
  - [x] 2.1 Implement `LEVELS` with ids 0–4, thresholds 0/1/3/6/10, names, colours, whispers
  - [x] 2.2 Implement `nightsOf`, `levelIdForNights`, `levelFor`, `houseLevel`, `nightCount`, `formatNights`
  - [x] 2.3 Add `HOUSE_LINES` captions so every level has report copy
  - [x] 2.4 Write `tests/test-haunts.py` (32 checks incl. 3 generated properties) and make it pass

- [x] 3. Persistence
  - [x] 3.1 Implement versioned `localStorage` load/save with full sanitisation
  - [x] 3.2 Handle private mode and corrupt JSON without throwing
  - [x] 3.3 Recompute levels from real elapsed time on every load

- [x] 4. The gate
  - [x] 4.1 Build the gateway screen: wordmark, premise, candle, single action
  - [x] 4.2 Unlock Web Audio from the click; fall back to silent entry when blocked
  - [x] 4.3 Skip the transition under `prefers-reduced-motion`

- [x] 5. The ledger
  - [x] 5.1 Add form with Enter submit, empty-input refusal, Escape to clear
  - [x] 5.2 Keyed task renderer with text, stage, age and per-task actions
  - [x] 5.3 Empty state with "summon three abandoned tasks"
  - [x] 5.4 Live-region summary of the ledger

- [x] 6. The costume (levels 1–4)
  - [x] 6.1 Craft the card layers: cobweb, ghost, eyes, scratches, fog, glitch
  - [x] 6.2 Write `.task[data-haunt]` rules for each level
  - [x] 6.3 Make the room react with `body[data-haunt]` (vignette, palette, grain)
  - [x] 6.4 Burn the candle down as the house level rises
  - [x] 6.5 Add `tools/check-haunt-parity.py` and keep all five surfaces in sync

- [x] 7. Contact (audio)
  - [x] 7.1 Build the ambient graph: drone, wind, presence, dissonance, shimmer, heartbeat
  - [x] 7.2 Add one-shots: rustle, nightfall, exorcism, bury, creak, wail
  - [x] 7.3 Mute with persisted preference; suspend on tab hide
  - [x] 7.4 Scale random events and heartbeat with the house level

- [x] 8. Actions
  - [x] 8.1 Exorcise: burn animation, ash burst, soul count, six-second undo
  - [x] 8.2 Bury: no soul, burial count, guilt copy, undo
  - [x] 8.3 Wind the clock: +1 night everywhere, shudder, nightfall cue, stirred report
  - [x] 8.4 Reset with two-step confirmation

- [x] 9. Accessibility and resilience
  - [x] 9.1 Labels, accessible names, focus rings, skip link
  - [x] 9.2 Reduced-motion path that keeps all information
  - [x] 9.3 `tools/check-a11y.py` for labels, live region, id wiring and imports

- [x] 10. Kiro workflow artifacts
  - [x] 10.1 Steering: product, tech, structure, haunt contract, review checklist
  - [x] 10.2 Spec: requirements, design, tasks (this file)
  - [x] 10.3 Hooks: save-time parity + wiring guards, spec-task progress, session orientation
  - [x] 10.4 `docs/KIRO_USAGE.md` write-up and `docs/DEMO_SCRIPT.md` shot list

- [x] 11. Ship
  - [x] 11.1 README with the ladder table, run instructions and repo map
  - [x] 11.2 Deploy to GitHub Pages and verify the live URL cold, signed out
  - [x] 11.3 Screenshots of the gateway, level 1–2 and level 4 for the README

## Follow-ups (post-MVP, not in this submission)

- [ ] 12. A "confessional" view that shows a task's full history
- [ ] 13. Import/export of the ledger as JSON
- [ ] 14. Optional weekly digest email (would need a backend — out of scope)
