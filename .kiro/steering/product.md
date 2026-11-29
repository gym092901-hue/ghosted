---
inclusion: always
---

# Product — GHOSTED

GHOSTED is a to-do list that haunts you. It is a small, complete, single-page
web app whose entire visual language is one idea: **what you put off does not
disappear, it becomes a ghost.** Every design decision has to serve that idea,
and none of them may break the app's usefulness as an actual to-do list.

## Who it is for

- People who already keep a list and feel guilty about it.
- Judges of Kiroween 2026 (Costume Contest), who will open the live URL, add a
  task, wind the clock, complete something, and decide within a minute whether
  the interface is memorable.
- Anyone on a phone at 1 a.m. who needs to add a task with one thumb.

## The one rule

The haunting is a **function of neglect**, not a random decoration. If a task
has been waiting longer, it must visibly and audibly decay further. Anything
that violates that correlation is a bug, even if it looks nice.

## Non-negotiable qualities

1. **It works.** Add, complete, delete, persist across reload, work offline
   after first load. No dead buttons, no fake states.
2. **It is instant.** No network calls, no loading spinners, no accounts.
3. **It is quiet until invited.** No audio before the candle is lit; respect
   `prefers-reduced-motion`; keep the tab usable while muted.
4. **It is private.** Task text never leaves the browser. No analytics, no
   third-party scripts beyond the Google Fonts stylesheet.
5. **It is reachable.** Keyboard-only use must reach every action; a screen
   reader must hear what changed; colour is never the only signal.

## Voice

Dry, gothic, second person, never jokey at the user's expense. The house
addresses "you" and remembers you. Copy is short: one line of whisper per card,
one line of report per level. No exclamation marks, no emoji in body copy.

## Out of scope (deliberately)

Accounts, sync, reminders/notifications, recurring tasks, projects/tags,
AI-generated tasks, a backend of any kind. If a feature needs a server, it is
not part of this project.
