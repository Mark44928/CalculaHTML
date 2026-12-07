# CalculaHTML

[![CI](https://github.com/Mark44928/CalculaHTML/actions/workflows/ci.yml/badge.svg)](https://github.com/Mark44928/CalculaHTML/actions/workflows/ci.yml)
[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](LICENSE)

Offline browser calculator. No frameworks, no build step.

**Live:** https://mark44928.github.io/CalculaHTML/

## What it does

- Basic arithmetic and scientific functions (`sin cos tan log ln √ x² x³ x^y 1/x n!`, `π`, `e`)
- Memory (`MC MR M+ M− MS`)
- History tape (up to 100 entries, copy or CSV download)
- Keyboard support + history recall with ↑/↓
- Share links via URL fragment
- Function graph (`G`) with presets, animated `t`, PNG export, area estimate
- Unit converter (`U`)
- Shortcut overlay (`?`)
- PWA: installable, works offline

## Themes

17 themes + System (auto):

Dark, Light, Gruvbox, Everforest, Tokyo Night, Dracula, Nord, Catppuccin Mocha, One Dark, Solarized Dark, Rose Pine, Monokai, GitHub Dark, Old Dark, Greenit, Bluney, Yellen

Choice is saved in `localStorage`.

## Run locally

```bash
git clone https://github.com/Mark44928/CalculaHTML.git
cd CalculaHTML
python3 -m http.server 8080
```

Or just open `index.html`. A local server is needed for the service worker.

## Keyboard shortcuts

| Key | Action |
|---|---|
| `0-9` `.` | input |
| `+ - * / ^` | operators |
| `Enter` / `=` | evaluate |
| `↑` / `↓` | history recall |
| `Backspace` | delete |
| `Esc` | clear all |
| `Delete` | clear entry |
| `%` | percent |
| `S` `C` `T` | sin / cos / tan |
| `L` `R` `Q` `I` `F` | ln / √ / x² / 1÷x / n! |
| `P` | π |
| `G` | graph |
| `U` | units |

## Structure

```
index.html
css/styles.css
js/app.js
assets/
offline.html
manifest.webmanifest
sw.js
```

## Dev

```bash
make check      # syntax + CSS/JS sync check + tests
make sync-size  # push css/styles.css into index.html
make start      # python3 -m http.server 8080
```

## License

MIT
