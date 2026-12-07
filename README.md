# CalculaHTML

[![CI](https://github.com/Mark44928/CalculaHTML/actions/workflows/ci.yml/badge.svg)](https://github.com/Mark44928/CalculaHTML/actions/workflows/ci.yml)
[![Pages](https://github.com/Mark44928/CalculaHTML/actions/workflows/pages.yml/badge.svg)](https://github.com/Mark44928/CalculaHTML/actions/workflows/pages.yml)
[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](LICENSE)

<p align="center">
  <a href="https://mark44928.github.io/CalculaHTML/"><img src="docs/screenshot.png" alt="CalculaHTML calculator" width="720"></a>
</p>

<p align="center">
  <img src="https://img.shields.io/github/license/Mark44928/CalculaHTML" alt="License">
  <a href="https://github.com/Mark44928/CalculaHTML/actions/workflows/ci.yml"><img src="https://github.com/Mark44928/CalculaHTML/actions/workflows/ci.yml/badge.svg" alt="CI"></a>
  <img src="https://img.shields.io/github/deployments/Mark44928/CalculaHTML/github-pages?label=pages" alt="GitHub Pages">
  <img src="https://img.shields.io/github/last-commit/Mark44928/CalculaHTML" alt="Last commit">
  <img src="https://img.shields.io/github/stars/Mark44928/CalculaHTML?style=social" alt="Stars">
</p>

A responsive calculator that runs entirely in the browser: 17 themes plus a System (auto) mode, scientific functions, memory, a history tape, keyboard support, and offline PWA support.

**Live demo:** https://mark44928.github.io/CalculaHTML/

## Features

- Basic arithmetic: `+ − × ÷`, percentages, sign toggle, backspace
- Scientific functions: `sin cos tan log ln √ x² x³ x^y 1/x n!`, constants `π` and `e`
- Memory: `MC MR M+ M− MS`
- History tape with up to 100 entries — copy it, or **download it as CSV** (RFC 4180) for spreadsheets
- **Keyboard history recall** — `↑` / `↓` to step through previous expressions
- **Share links** — URL fragment restores the latest calculation (no backend)
- 17 themes + System (auto light/dark): Dark, Light, Gruvbox, Everforest, Tokyo Night, Dracula, Nord, Catppuccin Mocha, One Dark, Solarized Dark, Rose Pine, Monokai, GitHub Dark, Old Dark, Greenit, Bluney, Yellen
- Keyboard support, copy result, angle mode (DEG/RAD)
- **Function graph** — press <kbd>G</kbd> for a canvas plot of `y = f(x)` with self-contained parser, PNG export, presets, animated `t` parameter, and area estimate (Simpson)
- **Unit converter** — press <kbd>U</kbd> for length, mass, temperature, data, speed, time, volume, area and energy
- **Keyboard shortcut overlay** — press <kbd>?</kbd>
- Responsive, accessible, reduced-motion friendly
- Progressive Web App: installable and offline-capable
- No frameworks, no build step

## Install as an app (PWA)

1. Open the [live demo](https://mark44928.github.io/CalculaHTML/) in Chrome, Edge, or Safari.
2. Use **Install app** / **Add to Home Screen**.
3. Launch it like a native app. The service worker caches the app shell so it keeps working offline.

## Usage

### Live

Open https://mark44928.github.io/CalculaHTML/ — nothing to install.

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
| `Enter` / `=` | evaluate |
| `↑` / `↓` | recall previous / next expression from history |
| `Backspace` | delete |
| `Esc` | clear all |
| `Delete` | clear entry |
| `%` | percent |
| `S` `C` `T` | sin / cos / tan |
| `L` `R` `Q` `I` `F` | ln / √ / x² / 1÷x / n! |
| `P` | π |
| `G` | graph `y = f(x)` |
| `U` | unit converter |

## Project structure

```
CalculaHTML/
├── index.html
├── css/styles.css
├── js/app.js
├── assets/
├── offline.html
├── manifest.webmanifest
├── sw.js
├── package.json
├── README.md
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
make check           # node --check + manifest + CSS/JS sync verification
make sync-size       # sync css/styles.css into index.html inline <style>
make start           # python3 -m http.server 8080
```

CI runs the JavaScript syntax check and validates `manifest.webmanifest` on every push and pull request.

## Browser support

Recent Chrome, Edge, Firefox, and Safari. The layout uses `color-mix()` and modern CSS, so older browsers may not render every theme effect correctly. PWA install depends on the browser.

## Contributing

Issues and pull requests are welcome. Keep the project framework-free and dependency-free.

## 🛠️ More from Mark44928

Tiny, dependency-free tools from the same family:

- [Pythonator](https://github.com/Mark44928/Pythonator) — Python rewrite of Plusalator — stdlib-only, `--eval`/`--json`
- [Solvamath](https://github.com/Mark44928/Solvamath) — terminal math puzzle game — seven puzzle types, daily seed, achievements
- [Bluney](https://github.com/Mark44928/Bluney) — blue-injected theme family — dark + light, single palette.json
- [Fluffless Prompt](https://github.com/Mark44928/FlufflessPrompt) — quiet Oh My Zsh theme — Git state, exit codes, clock
- [Weatui](https://github.com/Mark44928/Weatui) — friendly Open-Meteo weather TUI — saved cities, forecasts, no API key
- [Yellen](https://github.com/Mark44928/Yellen) — golden-yellow theme family — dark + light, single palette.json
- [Mark44928](https://github.com/Mark44928) — profile and project index
- [plusafetch](https://github.com/Mark44928/plusafetch) — C++23 fetch for Termux — ~23 ms, zero subprocesses on the default path
- [Plusalator](https://github.com/Mark44928/Plusalator) — C++17 calculator REPL — Qalculate-flavored, ghost autosuggest, 19 themes
- [GrubBlastersHTML](https://github.com/Mark44928/GrubBlastersHTML) — Turn-based artillery in one HTML file — 73 weapons, fully destructible terrain
- [SnakTUI](https://github.com/Mark44928/SnakTUI) — Snake game for the terminal — Textual + Python
- [Easy-Termux-Package-Manager](https://github.com/Mark44928/Easy-Termux-Package-Manager) — fzf-driven package manager for Termux — snapshots, audit, 194 tests
- [NoNameOS](https://github.com/Mark44928/NoNameOS) — OS simulation in a single C++17 file — virtual FS, real shell
- [Greenit](https://github.com/Mark44928/Greenit) — green-injected theme family — dark + light, single palette.json
- [android12-fastfetch](https://github.com/Mark44928/android12-fastfetch) — fastfetch config for Android 12 + native X11 Termux desktops
- [debloat-android-tv](https://github.com/Mark44928/debloat-android-tv) — ADB debloat for rooted Android 9+ TV sticks & boxes

## License

MIT — see [LICENSE](LICENSE).

---

<div align="center">
<img width="100%" src="https://api.star-history.com/svg?repos=Mark44928/CalculaHTML&type=Date" alt="Star history" />
</div>

---

**More projects:** [Mark44928's hub](https://mark44928.github.io/Mark44928/) — a family of dependency-free tools for Termux, Linux, and the terminal.
