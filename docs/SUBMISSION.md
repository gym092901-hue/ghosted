# Submission pack — Kiroween 2026

Everything here is ready to paste into Devpost. The only things left are the
ones that must happen under your own account: creating the repository, recording
the video, and pressing submit.

## Deadlines (Korea time)

| What | Deadline (PT) | Deadline (KST) |
| --- | --- | --- |
| Kiro credit request (optional, 4,000 credits) | Tue 1 Dec, 12:00 PM | **Wed 2 Dec, 05:00** |
| Registration closes | Fri 4 Dec, 2:00 PM | Fri 5 Dec, 07:00 |
| **Project submission** | Fri 4 Dec, 2:00 PM | **Fri 5 Dec, 07:00** |
| Judging | 16 Dec 2026 – 29 Jan 2027 | — |
| Winners announced | ~3 Feb 2027 | — |

No extensions. Submit a draft early — Devpost lets you save and edit.

## The repository

Public, MIT, with `/.kiro` at the root (spec, hooks, steering) and the license
detectable in the About panel.

- Repo: `https://github.com/gym092901-hue/ghosted`
- Live app: `https://gym092901-hue.github.io/ghosted/`
- Local check that everything is green:

  ```bash
  python3 tools/check-haunt-parity.py && python3 tools/check-a11y.py && python3 tests/test-haunts.py
  ```

## Devpost form — paste-ready

**Project name**

```
GHOSTED — a to-do list that haunts you
```

**Elevator pitch / tagline**

```
Every task you put off comes back. Finish it, and the ghost is released.
```

**Category**

```
Costume Contest
```

**Built with**

```
Kiro, JavaScript, CSS, Web Audio API, Canvas, GitHub Pages
```

**"Try it out" links**

```
https://gym092901-hue.github.io/ghosted/
```

No login is needed, so nothing goes in the private judging-credentials field.

**Text description**

```
GHOSTED is a working to-do list where the interface decays with neglect.

Every task records the night it was written. Each day you leave it alone, the
card sinks one stage deeper: DORMANT (clean paper) → RESTLESS (a cobweb, fog
inside the paper, a low hum) → STIRRING (a shape drifts behind the text, a
whisper appears) → POSSESSED (blinking eyes, scratches, a breathing red margin,
a heartbeat) → VENGEFUL (glitch, tremble, an uppercase scream, the whole room
darkens and the candle burns low). Finishing a task exorcises it: the card burns,
ash scatters across the screen, a bell rings, and the ghost is released. Deleting
instead only buries it — the ledger counts the bodies.

The horror is not decoration: it is a pure function of time, computed in
haunts.js and shared by the CSS, the copy and the audio engine, so the same
number drives what you see and what you hear. "Wind the clock" forces a night to
pass so the whole ladder can be seen in ten seconds instead of ten days.

Everything is client-side and dependency-free: no build step, no account, no
backend. Ambience is synthesised live with the Web Audio API (no audio files),
dust and ash are a single canvas, tasks persist in localStorage, and the app
honours prefers-reduced-motion, keyboard-only use and screen readers.

The repository ships the Kiro work as part of the project: a 14-requirement spec
with a design doc and task list, five steering documents (including a
fileMatch "haunt contract" and a manual review checklist), and five hooks that
run the level-parity and accessibility checkers on every save.
```

**Demo video**

```
<YouTube URL — public, under 3 minutes>
```

**How Kiro was used**

Use `docs/KIRO_USAGE.md` in the repository. Replace every **[FILL IN]** with
what you actually did, and delete any section you did not use — judges check the
write-up against the repo, and a claim you cannot show is worse than a smaller,
true one.

## Bonus prizes (optional, your call)

| Prize | What it needs | Notes |
| --- | --- | --- |
| Best Demo | automatic | every eligible submission is considered |
| Social Blitz | a public post starting with `#KiroweenHackathon26` describing your favourite thing about Kiro, posted during the submission period | the hashtag must be the very first text; add the post URL to the form |
| Bonus Blog | a public blog post about Kiro and this project, published during the period, saying it is written as part of Kiroween 2026 | your existing blog channels work |
| Best Ghost of Kiroween Past | only if you registered for Kiroween 2025 | the 2026 project must still be new |

One overall *or* category prize plus any number of bonus prizes.

## What is left for you

1. **Create the empty public repo** `ghosted` (no README, no .gitignore):
   <https://github.com/new?name=ghosted&visibility=public>. If the Pickle GitHub
   app only has access to selected repositories, add the new repo at
   <https://github.com/apps/pickle/installations/new>.
2. **Record the video** following `docs/DEMO_SCRIPT.md` (one take, voice only, no
   music), upload it to YouTube as Public, keep it under three minutes.
3. **Open the repo in Kiro once** and run one spec task + let a hook fire, so the
   Kiro write-up is true of your own session. Steps are in
   `docs/KIRO_USAGE.md` §9.
4. **Join the hackathon** on Devpost with your account and submit, pasting the
   fields above.
5. Optional: request Kiro credits before Wed 2 Dec 05:00 KST if you want them.

Nothing in this repository has been posted, uploaded or submitted anywhere.
