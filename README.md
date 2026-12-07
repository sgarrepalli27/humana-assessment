# humana-assessment: overview site (draft)

A static, interactive overview of a layered, reusable AI platform for personalized, proactive and predictive care. Plain HTML, CSS and vanilla JavaScript; no build step and no network calls. **Synthetic data only; draft; private.**

- Open `docs/index.html` in a browser, or run `python3 -m http.server -d docs` and visit http://localhost:8000.
- Section 5 (architecture) is fully worked; the assumptions table, token calculator (section 12) and source list are working drafts; other sections are marked stubs.
- `docs/assets/calc.js` is the calculator core. It mirrors a Python calculator kept elsewhere; `docs/assets/calc_vectors.json` holds vectors generated from the Python version. Run `node tests/js/check_calc.mjs` to confirm the JavaScript reproduces them (base case: 300M documents, routed and filtered, $6,457,500).
- Citations marked UNVERIFIED have not been confirmed against the source.

License: Apache 2.0 (see `LICENSE`).
