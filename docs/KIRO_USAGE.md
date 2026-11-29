# How Kiro was used — GHOSTED (Kiroween 2026, Costume Contest)

> **How to use this file**
> This is the write-up Devpost asks for ("Provide a write-up on how Kiro was
> used"), written as a working document rather than a marketing paragraph.
> Sections marked **[FILL IN]** need your own session evidence — the judges
> compare the write-up against the repo, so only keep sentences that are true of
> the session you actually ran. `docs/KIRO_USAGE.md` §9 is a 30-minute procedure
> that makes every claim below true if you have not run Kiro yet.

---

## 1. Which Kiro surface I used

**[FILL IN — pick the ones you actually used]**

- Kiro IDE — for the spec (requirements → design → tasks) and the run of the task
  list, plus the steering and hook panels.
- Kiro CLI — `kiro-cli` for the same repo from the terminal, mainly to run the
  spec tasks without the editor.
- Kiro Web / Kiro Crew — **[only if true]** ...

What differed in practice: the IDE is where the spec and the hooks live and where
you can *see* a hook fire after a save; the CLI is faster for iterating on the
checker scripts. **[FILL IN with one concrete example: a task you handed to each,
and which was faster.]**

## 2. The spec, and why it was written this way

`.kiro/specs/ghosted-mvp/` contains three artifacts:

- **requirements.md** — 14 requirements, each a user story plus EARS acceptance
  criteria ("WHEN … THEN THE SYSTEM SHALL …"). The important one is
  Requirement 3: the level of a card is a *function of nights*, monotonic, and
  recomputed without a reload. Writing that as an acceptance criterion — not as
  a vibe — is what made the rest of the build testable.
- **design.md** — the data model, the level algorithm, the render pipeline, the
  Web Audio graph, the interaction sequences (Mermaid), the error-handling table
  and the testing strategy.
- **tasks.md** — eleven numbered task groups with sub-tasks, each naming the
  artifact it produces and the check that proves it.

**What spec-driven development bought here.** The cheapest thing to build was a
spooky-looking note pile. The spec forced two decisions first: the *contract*
(five level ids shared by CSS, UI and audio) and the *guarantee* (levels are
monotonic in time). Those two sentences produced `tools/check-haunt-parity.py`
and `tests/test-haunts.py` — the only reason a solo build did not end up with
three files quietly disagreeing about what "possessed" looks like.

**Compared to vibe coding:** vibe coding produces a scary-looking card quickly and
then spends the following hour renaming `level-3` in four files. Writing the
contract and the guarantee down first costs about forty minutes of thinking and
removes that whole class of work. **[FILL IN: one sentence about a moment the
spec caught something before you wrote code.]**

## 3. Steering

Five files in `.kiro/steering/`, each using a different inclusion mode on purpose:

| File | Mode | What it changes about Kiro's answers |
| --- | --- | --- |
| `product.md` | always | The one rule — the haunting is a function of neglect, never random decoration — plus the "no backend, no accounts" boundary. |
| `tech.md` | always | Zero dependencies, no build step, no secrets, the ~120 KB budget, and the three commands that must pass before a commit. |
| `structure.md` | always | Where each kind of change belongs, and the five-step procedure for adding a level. |
| `haunt-contract.md` | `fileMatch` on `**/haunts.*`, `ui.js`, `audio.js`, `assets/css/**` | Loads only when a haunt file is open, so the ladder's invariants are in context exactly when they can be broken. |
| `review-checklist.md` | `manual` (`#review-checklist`) | A pre-commit ritual: three scripts, twelve browser checks, four submission checks. |

**The strategy that made the biggest difference:** putting the *non-goals* in
steering. Saying "if a feature needs a server it is not part of this project" in
`product.md` stopped a dozen tempting detours (sync, notifications, an AI that
writes your tasks) without a single argument in chat. **[FILL IN: one example
where steering changed an answer you got.]**

## 4. Hooks

Five hooks, three kinds of work — all of them exist in `.kiro/hooks/` and run in
Kiro IDE 1.x / CLI V3 (`version: "v1"`, `.kiro/hooks/*.json`).

| Hook | Trigger | What it does | Why it matters |
| --- | --- | --- | --- |
| `haunt-contract-parity` | `PostFileSave` on `assets/(css\|js)/**` | runs `python3 tools/check-haunt-parity.py` | fails the save if the five levels drift between js, css, ui and audio |
| `wiring-and-a11y-guard` | `PostFileSave` on `index.html` and `assets/js/**` | runs `python3 tools/check-a11y.py` | catches a `getElementById` that no longer resolves, an unlabelled control, a missing live region |
| `keep-kiro-tracked` | `PostFileSave` on `.gitignore` | agent prompt | the Kiroween rules can disqualify a repo that ignores `.kiro/` |
| `spec-task-progress` | `PostTaskExec` | agent prompt | ticks the task, re-runs the three checks, updates README/design when the ladder changed |
| `session-orientation` | `SessionStart` | agent prompt | one paragraph that puts any new session inside the project's rules |

The command hooks are genuine guards, not demos: run them by hand and they exit
1 with a list of exactly what broke (try it — `python3
tools/check-haunt-parity.py` after renaming one level). Wired to `PostFileSave`,
that failure reaches the agent on the same save that caused it, which in a repo
with no type system and no test runner is the entire safety net.

**[FILL IN: one line about a hook firing and catching something real, with the
message it printed.]**

## 5. MCP

**[FILL IN — or delete this section.]** No MCP server is part of the shipped
project; the app talks to nothing. If you added one during the build (a browser
inspector, a Lighthouse server, a screenshot tool), say which and what it
unlocked — judges specifically ask what MCP made possible that otherwise would
have been hard.

## 6. Property-based testing

`tests/test-haunts.py` runs the real `assets/js/haunts.js` inside QuickJS — no
bundler, no Node — and asserts both examples and *laws*:

- **monotonicity** — 400 random pairs of night counts; if `a ≤ b` then
  `level(a) ≤ level(b)`. A calm ghost after a rageful one is impossible by
  construction.
- **additivity** — 200 random tasks: wind the clock *k* times and the night count
  is exactly `nights + k`.
- **boundedness** — a sweep of night counts maps into 0…4, never `undefined`.

Why it matters: thresholds written as a chain of `if`s are exactly where
boundary bugs live — the level *above* a threshold is easy to get wrong by one,
and example-based tests only catch the examples you thought of. Asserting the
*laws* means a refactor that "fixes" one threshold cannot silently flatten the
middle of the ladder.

**[FILL IN: if a generated case actually caught something, say which one; if
not, say that the sweep passed first time and delete the anecdote.]**

## 7. Custom agents

**[FILL IN — only if you created one.]** A custom agent is a good fit for the
"costume review" role: an agent whose only job is to open the app at 375 px and at
level 4 and complain about contrast, legibility and reduced-motion. If you built
one, describe its resources (`file://.kiro/steering/**/*.md`) and what it caught.

## 8. Kiro powers

**[FILL IN — only if you used one.]** Nothing in this project needs a power at
runtime; if you used a spec/docs power while writing the requirements, name it
and what it produced.

## 9. Making this true in 30 minutes (if you have not run Kiro yet)

1. Install Kiro IDE, sign in, open this repository as the workspace.
2. Open the **Specs** panel → `ghosted-mvp`. Read `requirements.md`, then open
   `tasks.md` and run one unchecked group (the "Follow-ups" items are
   deliberately out of scope — run task 12 if you want a real one).
3. In the same session ask: *"Add a confessional view that shows a task's full
   history, following .kiro/steering/structure.md."* Watch the parity hook fire
   when files are saved.
4. Open the **Agent Hooks** panel and screenshot the five hooks.
5. Open the **Steering** panel and screenshot the inclusion mode of
   `haunt-contract.md` (`fileMatch`).
6. Run the three checks in the terminal and screenshot the output.
7. Copy those screenshots into `docs/kiro/` and link them here.

Then rewrite §1, §5, §7 and §8 to describe only what you did, and delete what you
did not. The repo artifacts (spec, hooks, steering, checks) are real either way;
the write-up must be too.
