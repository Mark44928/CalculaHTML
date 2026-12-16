// tests/test_logic.mjs — regression tests for the pure IIFE sections of
// js/app.js that are delimited by `// >>> NAME_BEGIN` / `// <<< NAME_END`
// markers. Mirrors the extraction approach of tests/test_csv.mjs.
// Run with:  node tests/test_logic.mjs
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";

const here = dirname(fileURLToPath(import.meta.url));
const source = readFileSync(join(here, "..", "js", "app.js"), "utf8");

function extract(name) {
  const begin = source.indexOf(`// >>> ${name}_BEGIN`);
  const end = source.indexOf(`// <<< ${name}_END`);
  if (begin < 0 || end < 0) {
    console.error(`FAIL: ${name} markers missing from js/app.js`);
    process.exit(1);
  }
  return source.slice(begin, end);
}

let pass = 0;
let fail = 0;
function check(label, got, want) {
  const gotJson = JSON.stringify(got);
  const wantJson = JSON.stringify(want);
  if (gotJson === wantJson) pass += 1;
  else {
    fail += 1;
    console.error(`FAIL ${label}: got ${gotJson} want ${wantJson}`);
  }
}

// ---- SETTINGS: loadSettings must survive hostile stored JSON ----
{
  const slice = extract("SETTINGS");
  const loadSettings = (raw) => {
    const localStorage = { getItem: () => raw };
    return new Function("localStorage", `${slice}\nreturn loadSettings;`)(localStorage)();
  };
  const defaults = { sound: false, haptics: true, thousands: true, precision: 12 };
  check("no stored settings -> defaults", loadSettings(null), defaults);
  check("corrupt json -> defaults", loadSettings("{nope"), defaults);
  check("non-object json -> defaults", loadSettings("42"), defaults);
  check("out-of-range precision is clamped", loadSettings('{"precision": 999}').precision, 100);
  check("zero precision is clamped", loadSettings('{"precision": 0}').precision, 1);
  check("negative precision is clamped", loadSettings('{"precision": -5}').precision, 1);
  check("non-numeric precision -> default", loadSettings('{"precision": "abc"}').precision, 12);
  check("fractional precision is rounded", loadSettings('{"precision": 7.6}').precision, 8);
  check("string bool does not leak", loadSettings('{"sound": "false"}').sound, false);
  check(
    "real booleans pass through",
    loadSettings('{"sound": true, "thousands": false}'),
    { ...defaults, sound: true, thousands: false },
  );
  check("numeric zero is not a boolean", loadSettings('{"haptics": 0}').haptics, true);
}

// ---- INPUTOP: a failed (e.g. division-by-zero) chain must not arm the next operator ----
{
  const slice = extract("INPUTOP");
  const build = (evaluateBody, initial) => new Function(
    `let current = ${JSON.stringify(initial.current)}, previous = ${JSON.stringify(initial.previous)}, operator = ${JSON.stringify(initial.operator)}, justEvaluated = false;
     const evaluate = ${evaluateBody};
     ${slice}
     return { inputOperator, state: () => ({ current, previous, operator, justEvaluated }) };`,
  )();
  // evaluate stubs mimic evaluate()'s outcomes by mutating the closure lets.
  const divZero = build(
    `() => { current = "Error"; operator = null; previous = ""; justEvaluated = true; }`,
    { current: "0", previous: "1", operator: "/" },
  );
  divZero.inputOperator("+");
  check("error chain does not arm operator", divZero.state().operator, null);
  check("error chain keeps Error on screen", divZero.state().current, "Error");
  check("error chain does not poison previous", divZero.state().previous, "");

  const happy = build(
    `() => { current = "17"; operator = null; previous = "12 + 5"; justEvaluated = true; }`,
    { current: "5", previous: "12", operator: "+" },
  );
  happy.inputOperator("*");
  check("happy path chains operator", happy.state().operator, "*");
  check("happy path carries result", happy.state().previous, "17");
  check("happy path resets current", happy.state().current, "0");
}

// ---- MEM: memory operations must not accumulate non-finite values ----
{
  const slice = extract("MEM");
  const build = (currentValue) => new Function(
    `let memory = 0, hasMemory = true;
     let current = ${JSON.stringify(currentValue)};
     const renderMemory = () => {};
     const showToast = () => {};
     ${slice}
     return { memAdd, memSub, memStore, state: () => ({ memory, hasMemory }) };`,
  )();
  const inf = build("1e999");
  inf.memStore();
  check("memStore of Infinity stores 0", inf.state().memory, 0);
  inf.memAdd();
  check("memAdd of Infinity adds 0", inf.state().memory, 0);
  const nan = build("Error");
  nan.memStore();
  check("memStore of NaN stores 0", nan.state().memory, 0);
  nan.memSub();
  check("memSub of NaN subtracts 0", nan.state().memory, 0);
  const finite = build("42");
  finite.memStore();
  finite.memAdd();
  check("finite values accumulate", finite.state().memory, 84);
}

// ---- HISTORYNAV: Up/Down recall must preserve the draft and clamp at both ends ----
{
  const slice = extract("HISTORYNAV");
  const historyMove = new Function(`${slice}\nreturn historyMove;`)();
  const entries = [{ expr: "1+1" }, { expr: "2+2" }, { expr: "3+3" }];

  check(
    "up from draft recalls newest and stores draft",
    historyMove(entries, -1, "9", "9", 1),
    { current: "1+1", cursor: 0, draft: "9" },
  );
  check(
    "up again recalls older",
    historyMove(entries, 0, "9", "1+1", 1),
    { current: "2+2", cursor: 1, draft: "9" },
  );
  check(
    "up clamps at oldest",
    historyMove(entries, 2, "9", "3+3", 1),
    { current: "3+3", cursor: 2, draft: "9" },
  );
  check(
    "down returns toward newest",
    historyMove(entries, 2, "9", "3+3", -1),
    { current: "2+2", cursor: 1, draft: "9" },
  );
  check(
    "down at newest restores draft",
    historyMove(entries, 0, "9", "1+1", -1),
    { current: "9", cursor: -1, draft: "9" },
  );
  check(
    "down at draft is a no-op",
    historyMove(entries, -1, "9", "9", -1),
    { current: "9", cursor: -1, draft: "9" },
  );
  check(
    "empty history is a no-op",
    historyMove([], -1, "9", "9", 1),
    { current: "9", cursor: -1, draft: "9" },
  );
  check(
    "stale cursor past the end clamps to last entry",
    historyMove([{ expr: "1+1" }], 5, "9", "9", 1),
    { current: "1+1", cursor: 0, draft: "9" },
  );
  check(
    "stale cursor does not crash the down direction either",
    historyMove([{ expr: "1+1" }, { expr: "2+2" }], 9, "9", "x", -1),
    { current: "1+1", cursor: 0, draft: "9" },
  );
}

// ---- HISTORYSTORE: stored history must survive reloads and reject junk ----
{
  const slice = extract("HISTORYSTORE");
  const parseHistory = new Function(`${slice}\nreturn parseHistory;`)();
  check("missing history -> empty", parseHistory(null), []);
  check("corrupt history -> empty", parseHistory("{nope"), []);
  check("non-array history -> empty", parseHistory('{"expr":"1"}'), []);
  check(
    "valid entries are kept",
    parseHistory('[{"expr":"1+1","result":"2"}]'),
    [{ expr: "1+1", result: "2" }],
  );
  check(
    "malformed entries are dropped",
    parseHistory('[{"expr":"1+1","result":"2"},{"expr":7},{"result":"3"},null]'),
    [{ expr: "1+1", result: "2" }],
  );
  check(
    "history is capped at 100 entries",
    parseHistory(JSON.stringify(Array.from({ length: 120 }, (_, i) => ({ expr: String(i), result: String(i) })))).length,
    100,
  );
}

// ---- ANS: recalling the last answer must append or replace, never corrupt ----
{
  const slice = extract("ANS");
  const api = new Function(`${slice}\nreturn { insertAns, repeatEquals };`)();
  check("ans replaces a just-evaluated result", api.insertAns("2", true, "42"), "42");
  check("ans replaces the default 0", api.insertAns("0", false, "42"), "42");
  check("ans appends to a live entry", api.insertAns("5", false, "42"), "542");
  check("ans recovers from an Error entry", api.insertAns("Error", false, "42"), "42");
  check("ans from Error last answer keeps entry", api.insertAns("5", false, "Error"), "5");
  check("ans with no last answer keeps entry", api.insertAns("5", false, ""), "5");
  check("ans result is capped at 20 chars", api.insertAns("123456789012345678", false, "42").length, 20);
  check(
    "repeat arms after = with the last operand",
    api.repeatEquals("2 + 3", "+", "5", true),
    { operator: "+", operand: "3" },
  );
  check(
    "repeat resolves display symbols back to operators",
    api.repeatEquals("2 × 3", "*", "6", true),
    { operator: "*", operand: "3" },
  );
  check("no repeat before any evaluation", api.repeatEquals("2 + 3", "+", "5", false), null);
  check("no repeat without an armed operator", api.repeatEquals("2 + 3", null, "5", true), null);
  check("no repeat when the operand equals the result", api.repeatEquals("2 + 5", "+", "5", true), null);
}

// ---- KEYGUARD: keys must never leak into the calculator behind a modal ----
{
  const slice = extract("KEYGUARD");
  const keyGuard = new Function(`${slice}\nreturn keyGuard;`)();
  const none = { graph: false, units: false, help: false, settings: false, greenit: false };
  check("no modal: calculator keys allowed", keyGuard(none, "5", "BODY"), "allow");
  check("no modal: Escape allowed (clears)", keyGuard(none, "Escape", "BODY"), "allow");
  check("no modal: focus in a field stays native", keyGuard(none, "5", "INPUT"), "native");
  check("no modal: select stays native", keyGuard(none, "ArrowDown", "SELECT"), "native");
  check("graph open: digits are swallowed", keyGuard({ ...none, graph: true }, "5", "BUTTON"), "ignore");
  check("graph open: operators are swallowed", keyGuard({ ...none, graph: true }, "+", "BODY"), "ignore");
  check("graph open: sci keys are swallowed", keyGuard({ ...none, graph: true }, "s", "BODY"), "ignore");
  check("graph open: Escape closes graph", keyGuard({ ...none, graph: true }, "Escape", "BUTTON"), "close:graph");
  check("graph open: g closes graph", keyGuard({ ...none, graph: true }, "g", "BODY"), "close:graph");
  check("graph open: Escape from inside a field closes graph", keyGuard({ ...none, graph: true }, "Escape", "INPUT"), "close:graph");
  check("graph open: other keys from a field stay native", keyGuard({ ...none, graph: true }, "ArrowLeft", "INPUT"), "native");
  check("units open: u closes units", keyGuard({ ...none, units: true }, "u", "BODY"), "close:units");
  check("units open: digits are swallowed", keyGuard({ ...none, units: true }, "9", "BODY"), "ignore");
  check("help open: ? closes help", keyGuard({ ...none, help: true }, "?", "BODY"), "close:help");
  check("help open: g does not stack the graph", keyGuard({ ...none, help: true }, "g", "BODY"), "ignore");
  check("settings open: undo-style keys are swallowed", keyGuard({ ...none, settings: true }, "z", "BODY"), "ignore");
  check("settings open: Escape closes settings", keyGuard({ ...none, settings: true }, "Escape", "BODY"), "close:settings");
  check("greenit open: digits are swallowed", keyGuard({ ...none, greenit: true }, "1", "BODY"), "ignore");
  check("greenit open: Escape closes greenit", keyGuard({ ...none, greenit: true }, "Escape", "BUTTON"), "close:greenit");
  check("stack order decides the topmost modal", keyGuard({ graph: true, units: true }, "Escape", "BODY"), "close:graph");
  check("missing openModals object is safe", keyGuard(null, "5", "BODY"), "allow");
}

// ---- SCIOP: function keys must not fire on a chain's placeholder 0 ----
{
  const slice = extract("SCIOP");
  const api = new Function(`${slice}\nreturn { sciOperand, sciPromptOp };`)();
  const sciOperand = api.sciOperand;
  check(
    "armed chain applies to the pending operand",
    sciOperand("sin", "0", "5", "+", false),
    { x: 5, consumePending: true },
  );
  check(
    "typed operand applies to the entry",
    sciOperand("sin", "3", "5", "+", false),
    { x: 3, consumePending: false },
  );
  check(
    "no chain applies to the entry",
    sciOperand("sqrt", "9", "", null, false),
    { x: 9, consumePending: false },
  );
  check(
    "just-evaluated keeps the chain armed",
    sciOperand("sq", "25", "5 + 20", "+", true),
    { x: 25, consumePending: false },
  );
  check(
    "constants never consume the chain",
    sciOperand("pi", "0", "5", "+", false),
    { x: 0, consumePending: false },
  );
  check(
    "rand never consumes the chain",
    sciOperand("rand", "0", "5", "+", false),
    { x: 0, consumePending: false },
  );
  check(
    "armed operator without a pending operand does not consume",
    sciOperand("ln", "0", "", "+", false),
    { x: 0, consumePending: false },
  );
  check(
    "negative pending operand is consumed too",
    sciOperand("abs", "0", "-7", "-", false),
    { x: -7, consumePending: true },
  );
  // Prompt-driven ops must defer chain consumption until their extra input
  // validates, so cancelling a prompt never drops the pending operand.
  check("yroot is a prompt op", api.sciPromptOp("yroot"), true);
  check("nCr is a prompt op", api.sciPromptOp("nCr"), true);
  check("nPr is a prompt op", api.sciPromptOp("nPr"), true);
  check("mod is a prompt op", api.sciPromptOp("mod"), true);
  check("sin is not a prompt op", api.sciPromptOp("sin"), false);
  check("pow10 is not a prompt op", api.sciPromptOp("pow10"), false);
  check("pi is not a prompt op", api.sciPromptOp("pi"), false);
  check("unknown names are not prompt ops", api.sciPromptOp("nope"), false);
}

// ---- SCIAPPLY: applySci against a stubbed DOM — prompt cancels keep the
// chain armed, every computed result updates lastAnswer (Ans).
{
  const start = source.indexOf("  const sci = {");
  const end = source.indexOf("  // Memory\n  function memClear");
  if (start < 0 || end < 0) {
    console.error("FAIL: sci-table/applySci anchors missing from js/app.js");
    process.exit(1);
  }
  const slice = source.slice(start, end);
  const build = (state, promptValue) => new Function(
    `const localStorage = { getItem: () => null };
     let current = ${JSON.stringify(state.current)}, previous = ${JSON.stringify(state.previous)},
         operator = ${JSON.stringify(state.operator)}, justEvaluated = ${JSON.stringify(state.justEvaluated)},
         lastAnswer = "0";
     const tape = [];
     const resetHistoryCursor = () => {};
     const formatNumber = (n) => (typeof n === "number" && Number.isFinite(n)) ? String(n) : "Error";
     const pushHistory = (e, r) => { tape.push([e, r]); };
     const updateDisplay = () => {};
     const beep = () => {};
     const prompt = () => ${JSON.stringify(promptValue)};
     ${slice}
     return { applySci, tape, state: () => ({ current, previous, operator, lastAnswer, justEvaluated }) };`,
  )();

  // Cancelled prompts must leave an armed chain exactly as it was.
  const chain = { current: "0", previous: "5", operator: "+", justEvaluated: false };
  for (const [name, bad] of [["yroot", null], ["nCr", null], ["nPr", "abc"], ["mod", "0"]]) {
    const h = build(chain, bad);
    h.applySci(name);
    const s = h.state();
    check(`${name}: cancelled prompt keeps the pending operand`, s.previous, "5");
    check(`${name}: cancelled prompt keeps the operator`, s.operator, "+");
    check(`${name}: cancelled prompt keeps the entry`, s.current, "0");
    check(`${name}: cancelled prompt stores nothing`, h.tape.length, 0);
  }
  // Valid prompt input consumes the chain and records the answer.
  const yroot = build({ current: "0", previous: "9", operator: "+", justEvaluated: false }, "2");
  yroot.applySci("yroot");
  check("yroot computes the nth root of the pending operand", yroot.state().current, "3");
  check("yroot consumes the chain", yroot.state().operator, null);
  check("yroot records Ans", yroot.state().lastAnswer, "3");
  const ncr = build({ current: "5", previous: "", operator: null, justEvaluated: false }, "2");
  ncr.applySci("nCr");
  check("nCr computes C(5,2)", ncr.state().current, "10");
  check("nCr records Ans", ncr.state().lastAnswer, "10");
  const npr = build({ current: "5", previous: "", operator: null, justEvaluated: false }, "2");
  npr.applySci("nPr");
  check("nPr computes P(5,2)", npr.state().current, "20");
  check("nPr records Ans", npr.state().lastAnswer, "20");
  const mod = build({ current: "10", previous: "", operator: null, justEvaluated: false }, "3");
  mod.applySci("mod");
  check("mod computes 10 mod 3", mod.state().current, "1");
  check("mod records Ans", mod.state().lastAnswer, "1");
  // Non-prompt computed results must update lastAnswer too.
  const pow10 = build({ current: "2", previous: "", operator: null, justEvaluated: false }, null);
  pow10.applySci("pow10");
  check("pow10 computes 10^2", pow10.state().current, "100");
  check("pow10 records Ans", pow10.state().lastAnswer, "100");
  const pow2 = build({ current: "10", previous: "", operator: null, justEvaluated: false }, null);
  pow2.applySci("pow2");
  check("pow2 computes 2^10", pow2.state().current, "1024");
  check("pow2 records Ans", pow2.state().lastAnswer, "1024");
  const sinH = build({ current: "0", previous: "90", operator: "+", justEvaluated: false }, null);
  sinH.applySci("sin");
  check("sin of the pending operand in DEG", sinH.state().current, "1");
  check("sin consumes the chain", sinH.state().previous, "");
  check("sin records Ans", sinH.state().lastAnswer, "1");
}

// ---- INPUTOP: an operator press after a sci key must evaluate the pending chain ----
{
  const slice = extract("INPUTOP");
  // Mimics "5 + 3 sin": the chain stays armed around the sin result with
  // justEvaluated set; arming a new operator must fold the chain first.
  const build = new Function(`
    let current = "0.0523", previous = "5", operator = "+", justEvaluated = true;
    const evaluate = () => { current = "5.0523"; previous = "5 + 0.0523"; operator = null; justEvaluated = true; };
    ${slice}
    return { inputOperator, state: () => ({ current, previous, operator, justEvaluated }) };
  `)();
  build.inputOperator("*");
  check("pending chain evaluates before arming a new operator", build.state().previous, "5.0523");
  check("new operator arms on the evaluated result", build.state().operator, "*");
  check("entry resets for the new operand", build.state().current, "0");
}

// ---- HISTFILTER: the tape filter must keep original indexes for reuse/delete ----
{
  const slice = extract("HISTFILTER");
  const historyFilter = new Function(`${slice}\nreturn historyFilter;`)();
  const entries = [
    { expr: "12 + 5", result: "17" },
    { expr: "sin(30)", result: "0.5" },
    { expr: "100 / 4", result: "25" },
  ];
  check("no query returns every row with its index", historyFilter(entries, ""), [
    { i: 0, expr: "12 + 5", result: "17" },
    { i: 1, expr: "sin(30)", result: "0.5" },
    { i: 2, expr: "100 / 4", result: "25" },
  ]);
  check("matches expression or result, case-insensitively", historyFilter(entries, "SIN"), [
    { i: 1, expr: "sin(30)", result: "0.5" },
  ]);
  check("result matches work too", historyFilter(entries, "25"), [
    { i: 2, expr: "100 / 4", result: "25" },
  ]);
  check("query is trimmed", historyFilter(entries, "  12  "), [
    { i: 0, expr: "12 + 5", result: "17" },
  ]);
  check("no match returns an empty list", historyFilter(entries, "zzz"), []);
  check("whitespace-only query behaves like no query", historyFilter(entries, "   ").length, 3);
  check("missing entries are tolerated", historyFilter(null, "x"), []);
}

// ---- LAUNCHHASH: PWA shortcut deep links must not collide with share links ----
{
  const slice = extract("LAUNCHHASH");
  const parseLaunchHash = new Function(`${slice}\nreturn parseLaunchHash;`)();
  check("#graph opens the graph", parseLaunchHash("#graph"), { modal: "graph" });
  check("#units opens the units", parseLaunchHash("#units"), { modal: "units" });
  check("#help opens the shortcut help", parseLaunchHash("#help"), { modal: "help" });
  check("share fragments are not launch links", parseLaunchHash("#q=%7B%7D"), null);
  check("unknown fragments are ignored", parseLaunchHash("#graphx"), null);
  check("case matters", parseLaunchHash("#Graph"), null);
  check("missing hash is ignored", parseLaunchHash(""), null);
  check("null hash is ignored", parseLaunchHash(null), null);
}

console.log(`logic: ${pass} passed, ${fail} failed`);
process.exit(fail === 0 ? 0 : 1);
