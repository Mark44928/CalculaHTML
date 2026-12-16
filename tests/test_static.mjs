// tests/test_static.mjs — static invariants over index.html / css / docs that
// unit tests cannot see: keypad grid fit, metadata counts, changelog order and
// the CRUSH.md ↔ AGENTS.md mirror. Run with: node tests/test_static.mjs
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";

const here = dirname(fileURLToPath(import.meta.url));
const read = (p) => readFileSync(join(here, "..", p), "utf8");
const html = read("index.html");
const css = read("css/styles.css");
const readme = read("README.md");
const contributing = read("CONTRIBUTING.md");
const agents = read("AGENTS.md");
const crush = read("CRUSH.md");

let pass = 0;
let fail = 0;
function check(label, got, want) {
  if (JSON.stringify(got) === JSON.stringify(want)) pass += 1;
  else {
    fail += 1;
    console.error(`FAIL ${label}: got ${JSON.stringify(got)} want ${JSON.stringify(want)}`);
  }
}
function checkTrue(label, cond) {
  if (cond) pass += 1;
  else { fail += 1; console.error(`FAIL ${label}`); }
}

// ---- Keypad grid: every .key-row must fit the 5-column grid, or a button
// wraps onto a second row (the Ans-button overflow regression).
const rows = [...html.matchAll(/<div class="key-row([^"]*)">([\s\S]*?)<\/div>\s*(?=<!--|<section|<\/div>)/g)];
checkTrue("keypad rows were found", rows.length >= 10);
for (const row of rows) {
  const buttons = [...row[2].matchAll(/<button\b[^>]*>/g)].map((m) => m[0]);
  const units = buttons.reduce((sum, tag) => sum + (/class="[^"]*\bwide\b/.test(tag) ? 2 : 1), 0);
  checkTrue(`keypad row fits 5 columns (${buttons.length} buttons, ${units} units)`, units <= 5 && units > 0);
}
// The bottom row must carry the Ans key.
const bottom = rows[rows.length - 1][2];
checkTrue("bottom row has the Ans button", /data-action="ans"/.test(bottom));
checkTrue("bottom row has equals", /data-action="equals"/.test(bottom));

// ---- The 4-column override cannot render 5-button rows; it must stay gone.
checkTrue("no 4-column .key-row override in css", !/\.key-row\s*\{[^}]*repeat\(4/.test(css));

// ---- Single universal box-sizing reset (the duplicate was removed).
check("exactly one universal box-sizing rule", (css.match(/\*\s*\{[^}]*box-sizing:\s*border-box[^}]*\}/g) || []).length, 1);

// ---- Theme counts: the app ships 17 themes + System; metadata must agree.
checkTrue("no stale '20+ themes' claim", !/20\+ themes/.test(html));
checkTrue("no stale 'Twenty themes' claim", !/Twenty themes/.test(html));
const ld = /<script type="application\/ld\+json">([\s\S]*?)<\/script>/.exec(html);
checkTrue("JSON-LD present", !!ld);
let ldOk = false;
try {
  const parsed = JSON.parse(ld[1]);
  ldOk = parsed["description"].includes("17 themes");
} catch (e) { /* invalid JSON-LD */ }
checkTrue("JSON-LD is valid and says 17 themes", ldOk);

// ---- Precision input bounds must match the tested 1..100 clamp in app.js.
const precision = /id="setPrecision"[^>]*min="(\d+)"[^>]*max="(\d+)"/.exec(html);
checkTrue("setPrecision input found", !!precision);
check("setPrecision min matches the clamp", precision && precision[1], "1");
check("setPrecision max matches the clamp", precision && precision[2], "100");

// ---- README changelog bullets must ascend by version.
const versions = [...readme.matchAll(/^- v(\d+)\.(\d+)\.(\d+)/gm)].map((m) => [Number(m[1]), Number(m[2]), Number(m[3])]);
checkTrue("changelog entries were found", versions.length >= 8);
const ascending = versions.every((v, i) => i === 0 || (v[0] > versions[i - 1][0] || (v[0] === versions[i - 1][0] && v[1] > versions[i - 1][1])));
checkTrue("changelog versions ascend", ascending);

// ---- Docs stay in sync.
check("CRUSH.md mirrors AGENTS.md", crush, agents);
checkTrue("CONTRIBUTING points at make check", contributing.includes("make check"));

console.log(`static: ${pass} passed, ${fail} failed`);
process.exit(fail === 0 ? 0 : 1);