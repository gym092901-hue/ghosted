---
inclusion: fileMatch
fileMatchPattern: ["**/haunts.*", "**/ui.js", "**/audio.js", "assets/css/**"]
---

# The haunt contract

Five levels. One function. No exceptions.

```
0 DORMANT    0 nights    just written — clean paper
1 RESTLESS   1–2 nights  a cobweb, a hum, the room a little darker
2 STIRRING   3–5 nights  a shape behind the text, a whisper appears
3 POSSESSED  6–9 nights  eyes, scratches, breathing border, red margin
4 VENGEFUL   10+ nights  glitch, tremble, screaming whisper, the house reacts
```

## Invariants

1. `levelIdForNights(n)` is **monotonic**: more nights never means a calmer
   ghost. `tests/test-haunts.py` proves it on generated inputs.
2. `nightsOf(task, now) === realNights + task.winds`, where `realNights` is
   floored days since `lastTouchedAt`, clamped at 0 for clock skew.
3. Every level id in `LEVELS` has: a `.task[data-haunt="n"]` rule in
   `haunts.css`, a colour, a `HOUSE_LINES` caption, and — for ids 1–4 — at
   least one whisper.
4. `body[data-haunt="n"]` exists for every level above 0, so the *room* reacts,
   not just the card.
5. `audio.js#setLevel` clamps input to 0–4 and only ever adds layers.
6. Reduced motion removes animation but **never** removes information: the
   stage label, the whisper line and the meta text stay.

## When you touch any of these files

- Change one level, change all five surfaces in the same commit.
- Run `python3 tools/check-haunt-parity.py` (the save hook runs it too).
- Do not invent a sixth level without updating `MAX_LEVEL`, the meter (five
  segments), the legend and the README ladder.
- Never let decoration break legibility: task text must stay at WCAG AA
  contrast against the paper even at level 4.
