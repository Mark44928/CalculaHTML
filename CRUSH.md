# AGENTS.md — CalculaHTML

## Project

Static HTML/CSS/JS calculator. No build tooling, no dependencies. Open `index.html` directly. CI at `.github/workflows/ci.yml`.

## Termux Notes

- Working dir: `~/repos/CalculaHTML` (/data/data/com.termux/files/home/repos/CalculaHTML)
- Use `TMPDIR=/data/data/com.termux/files/usr/tmp` for any temp work.
- No FHS paths, no sudo.

## Conventions

- Keep everything in `index.html`, `css/styles.css`, `js/app.js`. Do not introduce frameworks.
- `index.html` carries three script blocks: the head theme-boot snippet, the engine `<script id="calcEngine">` — the only block `make sync-js` / `make check` touch — and the service-worker registration. Keep the `calcEngine` anchor intact.
- Themes are defined as CSS custom properties under `[data-theme="..."]` in `css/styles.css`. Add new themes there and register an `<option>` in `index.html`.
- Calculator logic lives in the IIFE in `js/app.js`. State: `current`, `previous`, `operator`, `memory`, `history`, plus `historyCursor`/`historyDraft` for Up/Down recall and `historyQuery` for the tape filter; `angleMode` persists as `calc-angle`. Unit tables and `convertUnit` live in the `UNITS` marker section.
- No comments unless necessary; match existing style.

## Tasks

- Theme: add `[data-theme="name"]` block with all CSS vars, then `<option value="name">`.
- Button: add `<button class="btn" data-action data-value>` in `.keys` grid, handle in `handleAction`.
- Test: open `index.html` in a browser or `python3 -m http.server 8080`.

## Verification

- `node --check js/app.js` — JS syntax
- `node --check sw.js` — service worker syntax
- `JSON.parse(fs.readFileSync('manifest.webmanifest'))` — manifest valid
- `make check` — all of the above + verifies inline CSS **and** JS match the single-file `index.html` (a JS edit that never reaches the page is the silent-failure mode this guards)
- `node tests/test_csv.mjs` — unit tests for the history CSV builder (extracted via markers, 14 assertions)
- `node tests/test_logic.mjs` — regression tests for the settings loader, operator chaining, memory ops, Up/Down history recall, Ans/repeat, the modal key guard, sci-operand selection, applySci prompt-cancel/Ans recording, the history filter and launch-hash deep links (extracted via markers)
- `node tests/test_units.mjs` — unit-converter regression tests (extracted via the UNITS markers)
- `node tests/test_graph.mjs` — graph compiler + Simpson area regression tests (extracted via markers, 23 assertions)
- `node tests/test_graph_presets.mjs` — graph-preset parsing/serialization regression tests (extracted via the GRAPH_PRESETS markers)
- `node tests/test_share.mjs` — share-link codec regression tests (extracted via the SHARE markers)
- `node tests/test_smoke.mjs` — DOM-stub smoke test: boots the whole engine against a hand-rolled DOM (init, keypad flow, Ans, angle toggle, modal key guard, history filter, copy guard)
- `node tests/test_static.mjs` — static invariants: keypad rows fit the 5-column grid, no stale theme counts, valid JSON-LD, precision bounds match the clamp, changelog order, CRUSH.md ↔ AGENTS.md mirror
- `make sync-size` / `make sync-js` — sync `css/styles.css` / `js/app.js` into `index.html`
- Manual smoke test in browser (the CSV download and `?` overlay need a real browser)
