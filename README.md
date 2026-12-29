# CalculaHTML

> **Discontinued.** This project is archived and no longer maintained.

[![CI](https://github.com/Mark44928/CalculaHTML/actions/workflows/ci.yml/badge.svg)](https://github.com/Mark44928/CalculaHTML/actions/workflows/ci.yml)
[![Pages](https://github.com/Mark44928/CalculaHTML/actions/workflows/pages.yml/badge.svg)](https://github.com/Mark44928/CalculaHTML/actions/workflows/pages.yml)
[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](LICENSE)

<p align="center">
  <a href="https://mark44928.github.io/CalculaHTML/"><img src="docs/screenshot.png" alt="CalculaHTML calculator" width="720"></a>
</p>

<!-- screenshot.png is from Nov 2026 (pre-flat-polish); live demo shows current UI -->

<p align="center">
  <img src="https://img.shields.io/github/license/Mark44928/CalculaHTML" alt="License">
  <a href="https://github.com/Mark44928/CalculaHTML/actions/workflows/ci.yml"><img src="https://github.com/Mark44928/CalculaHTML/actions/workflows/ci.yml/badge.svg" alt="CI"></a>
  <img src="https://img.shields.io/github/deployments/Mark44928/CalculaHTML/github-pages?label=pages" alt="GitHub Pages">
  <img src="https://img.shields.io/github/last-commit/Mark44928/CalculaHTML" alt="Last commit">
  <img src="https://img.shields.io/github/stars/Mark44928/CalculaHTML?style=social" alt="Stars">
</p>

A responsive calculator that runs entirely in the browser. It has 17 themes plus a System (auto) mode, scientific functions, memory, a history tape, keyboard support and offline PWA support.

**Live demo:** https://mark44928.github.io/CalculaHTML/

<!-- screenshots -->

## Screenshots

![CalculaHTML (live site)](docs/screenshot-web.png)

## Features

- Basic arithmetic: `+ − × ÷`, percentages, sign toggle, backspace
- **Ans key**: insert the last answer (button or <kbd>A</kbd>). Pressing `=`
  again repeats the last operation
- Scientific functions: `sin cos tan log ln √ x² x³ x^y 1/x n!`, constants
  `π`, `e`, `τ` and `φ`
- Memory: `MC MR M+ M− MS`
- History tape with up to 100 entries, plus a **live filter box** that matches
  the expression or the result. Copy an entry, or **download the tape as CSV**
  (proper RFC 4180 quoting) for spreadsheets and record keeping
- **Keyboard history recall**: press `↑` / `↓` to step through previous
  expressions without leaving the keypad. Typing resumes your draft
- **Share links**: copy a URL that restores the latest calculation and result
  when opened (expression and value live in the URL fragment, no backend)
- 17 themes + System (auto light/dark): Dark, Light, Gruvbox, Everforest, Tokyo Night, Dracula, Nord, Catppuccin Mocha, One Dark, Solarized Dark, Rose Pine, Monokai, GitHub Dark, Old Dark, Greenit, Bluney, Yellen
- Keyboard support, copy result, angle mode (DEG/RAD) that **persists across
  reloads** and feeds the graph parser
- **Function graph**: press <kbd>G</kbd> for a canvas plot of `y = f(x)`.
  Accepts `x`, `+ − * / ^`, `sin cos tan ln log log2 sqrt abs exp` and the
  constants `pi tau phi e`, implicit multiplication (`2x`, `3sin(x)`), a custom
  x-range and live redraw. The parser is self-contained (no `eval`). You also get
  one-tap **PNG export** of the current plot, reusable **graph presets**
  (built-in trig, polynomial, exponential and reciprocal curves, plus your own
  saved ranges and formulas kept locally), an optional `t` parameter with a
  slider and **Play t** animation, and an **Estimate area** toggle that
  approximates ∫ f₁(x) dx over the current x-range (Simpson's rule, first curve
  only)
- **Unit converter**: press <kbd>U</kbd> for length, mass, temperature, data,
  speed, time, volume, area and energy conversions, with swap and copy result
- **Keyboard shortcut overlay**: press <kbd>?</kbd> any time to see every
  shortcut (operators, scientific keys, percent semantics, Esc to close).
  Open dialogs own the keyboard while they are up: <kbd>Esc</kbd> (or the
  dialog's own key, <kbd>G</kbd> / <kbd>U</kbd> / <kbd>?</kbd>) closes them and
  no other key leaks into the calculator behind. Focus is trapped inside and
  returned to the opener on close
- Responsive layout, accessible controls, reduced-motion friendly
- Progressive Web App: installable, offline-capable (manifest + service
  worker), with **app shortcuts** that deep-link straight into the graph,
  the unit converter or the shortcut overlay
- No frameworks and no build step. Google Fonts load when online and fall back to system fonts offline.
- v1.1.0 also fixes: `%` now means "percent **of the pending operand**" for
  `+`/`−` (200+10% = 220), undo/redo restore the history tape, the service
  worker precaches only what the page actually fetches **and** serves the
  cached shell when offline (launching the installed app offline no longer
  falls back to offline.html), the CSV download keeps its blob URL alive
  long enough for the browser to pick it up (immediate revoke aborted the
  download in Firefox), and CI runs
  `make check` (inline CSS **and** JS sync) plus the CSV unit tests.
- v1.2.0 adds **keyboard history recall**: `↑` steps back through previous
  expressions, `↓` returns toward the draft, and any fresh input clears the
  recall cursor. The pure navigation rule is covered by `tests/test_logic.mjs`.
- v1.3.0 adds the **Unit converter**: 9 categories, temperature-aware
  conversions, swap, copy, an automatic current-result seed and 16 unit tests.
- v1.4.0 adds **graph presets**: built-in curve sets, save/load/delete for up to
  12 custom formulas and x-ranges, stored in `localStorage`, with dedicated
  preset tests alongside the graph parser suite.
- v1.5.0 adds **animated graphs**: expressions can use `t`, a slider selects the
  value, and **Play t** animates it without adding another parser or dependency.
- v1.6.0 adds the graph **Estimate area** toggle: a 1000-panel Simpson's-rule
  estimate of ∫ f₁(x) dx over the current x-range (first curve only, even with
  overlays plotted), shown in the status line. Invalid, empty, non-finite or
  too-wide cases show an error instead of crashing. One new Simpson self-check,
  98 checks in total.
- v1.8.0 adds the **Yellen** gold theme and refreshes the service-worker shell.
- v1.9.0 persists the calculation history across reloads (last 100 entries,
  filtered against corrupt storage) so the tape survives closing the app.
- v1.10.0 adds the **history tape filter**, **Ans recall** with repeat-equals,
  a persisted **DEG/RAD angle mode**, PWA **app shortcuts** (deep links to the
  graph, unit converter and shortcut overlay) and hardened **modal keyboard
  handling**: open dialogs trap focus, restore it to the opener on close and
  swallow every key that would otherwise leak into the calculator behind them.
  Function keys no longer fire on the placeholder operand of a pending chain
  (`5 + sin` applies to the 5, not to `sin(0)`), and the single-file sync now
  anchors on `<script id="calcEngine">` so the head theme-boot snippet can
  coexist with it.

## Install as an app (PWA)

1. Open the [live demo](https://mark44928.github.io/CalculaHTML/) in Chrome, Edge, or Safari.
2. Use **Install app** / **Add to Home Screen**.
3. Launch it like a native app. The service worker caches the app shell so it keeps working offline.

## Usage

### Live

Open https://mark44928.github.io/CalculaHTML/. Nothing to install.

### Local

```bash
git clone https://github.com/Mark44928/CalculaHTML.git
cd CalculaHTML
python3 -m http.server 8080
# open http://localhost:8080
```

Opening `index.html` directly also works, but a local server enables the service worker and PWA install.

## Themes

Switch themes from the dropdown or the color swatches. The choice is saved in `localStorage`. **System** follows your OS light/dark preference.

## Keyboard shortcuts

| Key | Action |
|---|---|
| `0-9`, `.` | input |
| `+ - * / ^` | operators |
| `Enter` / `=` | evaluate (press again to repeat the last operation) |
| `↑` / `↓` | recall previous / next expression from history |
| `Backspace` | delete |
| `Esc` | clear all (closes an open dialog first) |
| `Delete` | clear entry |
| `%` | percent |
| `A` | Ans: insert the last answer |
| `S` `C` `T` | sin / cos / tan |
| `L` `R` `Q` `I` `F` | ln / √ / x² / 1÷x / n! |
| `P` | π |
| `G` | graph `y = f(x)` (self-contained parser) |
| `U` | unit converter |
| `?` | keyboard shortcut overlay |

While a dialog is open it owns the keyboard: <kbd>Esc</kbd> or the dialog's
own key (<kbd>G</kbd>, <kbd>U</kbd>, <kbd>?</kbd>) closes it, and every other
key, including <kbd>Ctrl</kbd>+<kbd>Z</kbd>, is kept away from the calculator
behind it. Text fields inside dialogs keep their native keys.

## Project structure

```
CalculaHTML/
├── index.html
├── css/styles.css
├── js/app.js
├── assets/
│   ├── icon.svg
│   ├── icon-192.png / icon-512.png
│   ├── maskable-192.png / maskable-512.png
│   ├── apple-touch-icon.png
│   ├── favicon-32.png
│   └── preview.svg
├── offline.html
├── manifest.webmanifest
├── sw.js
├── package.json
├── README.md
├── AGENTS.md
├── LICENSE
├── Makefile
└── .github/workflows/
    ├── ci.yml
    └── pages.yml
```

## Development

No dependencies to install.

```bash
npm run check        # node --check js/app.js
make check           # node --check + manifest + inline CSS/JS sync verification
make sync-size       # sync css/styles.css into index.html inline <style>
make sync-js         # sync js/app.js into index.html <script id="calcEngine">
make start           # python3 -m http.server 8080
```

CI runs `make check` on every push and pull request: syntax checks, manifest
validation, inline CSS/JS sync, the theme-drift guard and every test suite,
plus the CSV and logic suites.

## Browser support

Recent Chrome, Edge, Firefox, and Safari. The layout uses `color-mix()` and modern CSS, so older browsers may not render every theme effect correctly. PWA install depends on the browser.

## Contributing

Issues and pull requests are welcome. See [CONTRIBUTING.md](CONTRIBUTING.md).
Keep the project framework-free and dependency-free.

## More from Mark44928

Tiny tools from the same family:

- [Pythonator](https://github.com/Mark44928/Pythonator): a Python rewrite of Plusalator, stdlib-only, with `--eval`/`--json`
- [Solvamath](https://github.com/Mark44928/Solvamath): terminal math puzzle game with seven puzzle types, daily seed and achievements
- [Bluney](https://github.com/Mark44928/Bluney): blue-injected theme family, dark and light, from a single palette.json
- [Fluffless Prompt](https://github.com/Mark44928/FlufflessPrompt): quiet Oh My Zsh theme showing Git state, exit codes and the clock
- [Weatui](https://github.com/Mark44928/Weatui): friendly Open-Meteo weather TUI with saved cities and forecasts, no API key
- [Yellen](https://github.com/Mark44928/Yellen): golden-yellow theme family, dark and light, from a single palette.json
- [Mark44928](https://github.com/Mark44928): profile and project index
- [plusafetch](https://github.com/Mark44928/plusafetch): C++23 fetch for Termux, ~23 ms, zero subprocesses on the default path
- [Plusalator](https://github.com/Mark44928/Plusalator): C++17 calculator REPL, Qalculate-flavored, ghost autosuggest, 19 themes
- [GrubBlastersHTML](https://github.com/Mark44928/GrubBlastersHTML): turn-based artillery in one HTML file, 73 weapons, fully destructible terrain
- [SnakTUI](https://github.com/Mark44928/SnakTUI): Snake game for the terminal, Textual + Python
- [Easy-Termux-Package-Manager](https://github.com/Mark44928/Easy-Termux-Package-Manager): fzf-driven package manager for Termux with snapshots, audit and 194 tests
- [NoNameOS](https://github.com/Mark44928/NoNameOS): OS simulation in a single C++17 file, virtual FS, real shell
- [Greenit](https://github.com/Mark44928/Greenit): green-injected theme family, dark and light, from a single palette.json
- [android12-fastfetch](https://github.com/Mark44928/android12-fastfetch): fastfetch config for Android 12 + native X11 Termux desktops
- [debloat-android-tv](https://github.com/Mark44928/debloat-android-tv): ADB debloat for rooted Android 9+ TV sticks & boxes
- [Android9-audios](https://github.com/Mark44928/Android9-audios): 217 stock Android 9 system sounds + per-file SHA-256

## License

MIT. See [LICENSE](LICENSE).

---

<div align="center">
<img width="100%" src="https://api.star-history.com/svg?repos=Mark44928/CalculaHTML&type=Date" alt="Star history" />
</div>

---

**More projects:** [Mark44928's hub](https://mark44928.github.io/Mark44928/), a family of mostly small tools for Termux, Linux, and the terminal; a few TUIs lean on Textual or FTXUI.
