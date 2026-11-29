---
inclusion: always
---

# Technology — GHOSTED

## Stack (fixed)

| Concern | Choice | Why |
| --- | --- | --- |
| Markup | hand-written `index.html` | one screen, no templating needed |
| Styling | three plain CSS files, custom properties | the haunting *is* CSS; a framework would fight it |
| Behaviour | native ES modules (`type="module"`) | no build step, no bundler, no dependency tree |
| Persistence | `localStorage` (`ghosted.v1`) | single user, single device, zero backend |
| Audio | Web Audio API, fully synthesised | no asset licensing, no downloads, layers can cross-fade |
| Motion | CSS keyframes + one `<canvas>` for dust | cheap, GPU-friendly, easy to damp for reduced motion |
| Hosting | GitHub Pages (static, branch `main`, root) | free, no login, stable URL |

## Hard constraints

- **No build step.** `python3 -m http.server` must be enough to run it. There is
  no `package.json`, and adding one is a product decision, not an implementation
  detail.
- **No runtime dependencies.** Nothing fetched at runtime except the Google
  Fonts stylesheet, which must degrade to a serif/mono stack when unavailable.
- **No inline event handlers, no `eval`.** Events are delegated from `main.js`.
- **No API keys, tokens, or secrets anywhere in the repo.** The app talks to no
  network service.
- **Budget:** first load under ~120 KB transferred excluding fonts; steady-state
  animation at 60 fps on a mid-range phone; audio nodes created once at unlock.

## Browser support

Evergreen Chrome, Edge, Firefox and Safari (last two versions), including iOS
Safari. `CSS.escape`, optional chaining and `crypto.randomUUID` are used with
fallbacks where they matter.

## Code style

- 2-space indent, semicolons, double quotes, trailing commas in multiline
  literals — match the surrounding file rather than reformatting it.
- Modules export functions or single classes; no default exports.
- All user-visible strings live in JS (`haunts.js` copy tables) or `index.html`,
  never hard-coded inside a template string that also builds markup.
- Every DOM id used by `main.js` must exist in `index.html`
  (`tools/check-a11y.py` enforces this).
- `try/catch` around anything that touches `localStorage` or Web Audio; the app
  must remain usable in private mode and on browsers without audio.

## Verification (run before every commit)

```bash
python3 tools/check-haunt-parity.py   # the five levels agree everywhere
python3 tools/check-a11y.py           # labels, live region, ids, imports
python3 tests/test-haunts.py          # level maths, including generated cases
python3 tests/test-dom-smoke.py       # optional: drives the modules without a browser
```
