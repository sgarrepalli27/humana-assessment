// Compares docs/assets/calc.js with the vectors that the Python calculator generated.
// Usage: node tests/js/check_calc.mjs   (exit code 0 = agree)
import { readFileSync } from "node:fs";
import { createRequire } from "node:module";

const require = createRequire(import.meta.url);
const Calc = require("../../docs/assets/calc.js");
const vectors = JSON.parse(readFileSync(new URL("../../docs/assets/calc_vectors.json", import.meta.url)));

let failures = 0;
let checks = 0;
function close(a, b, path) {
  checks++;
  const tol = 1e-9 * Math.max(1, Math.abs(a), Math.abs(b));
  if (!(Math.abs(a - b) <= tol)) {
    failures++;
    console.error(`MISMATCH ${path}: js=${a} python=${b}`);
  }
}
function compare(js, py, path) {
  if (typeof py === "number") return close(js, py, path);
  if (typeof py === "boolean" || typeof py === "string") {
    checks++;
    if (js !== py) { failures++; console.error(`MISMATCH ${path}: js=${js} python=${py}`); }
    return;
  }
  if (Array.isArray(py)) {
    py.forEach((v, i) => compare(js[i], v, `${path}[${i}]`));
    return;
  }
  for (const k of Object.keys(py)) compare(js[k], py[k], `${path}.${k}`);
}

for (const c of vectors.token_cost_cases) compare(Calc.tokenCosts(c.inputs), c.expected, c.name);
vectors.preview.forEach((c, i) => compare(Calc.preview(c.inputs, c.threshold), c.expected, `preview[${i}]`));
vectors.budget.forEach((c, i) => compare(Calc.budgetStatus(c.spent, c.pending, c.budget, c.warn), c.expected, `budget[${i}]`));
vectors.forecast.forEach((c, i) =>
  compare(Calc.forecastMonthly(c.inputs, c.new_docs_per_year, c.reextract_share, c.backfill_months), c.expected, `forecast[${i}]`));

// The page's defaults are the Python defaults, key for key.
const pyDefaults = vectors.token_cost_cases.find((c) => c.name === "base_300M").inputs;
compare(Calc.DEFAULTS, pyDefaults, "DEFAULTS");
checks++;
if (Object.keys(Calc.DEFAULTS).length !== Object.keys(pyDefaults).length) { failures++; console.error("DEFAULTS key sets differ"); }
// The page's second preset equals the preset the vectors were generated with.
const briefInputs = vectors.token_cost_cases.find((c) => c.name === "brief_preset").inputs;
compare({ ...Calc.DEFAULTS, ...Calc.BRIEF_PRESET }, briefInputs, "BRIEF_PRESET");

// The base case the v3 document states.
const base = Calc.tokenCosts({});
checks++;
if (base.routed_filtered_total !== 6457500) { failures++; console.error(`base case is ${base.routed_filtered_total}, expected 6457500`); }

console.log(`${checks} checks, ${failures} failures`);
process.exit(failures ? 1 : 0);
