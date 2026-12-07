/* Overview page behavior: detail panel (section 5) and the cost calculator (section 12).
 * No network calls. All numbers are computed from visible inputs with calc.js. */
(function () {
  "use strict";
  var D = window.OVERVIEW.details;
  var SOURCES = {
    S1: ["NCQA CBP", "https://www.ncqa.org/hedis/measures/controlling-high-blood-pressure/", false],
    S3: ["Wellcare HEDIS MY2026", "https://www.wellcare.com/", false],
    S5: ["NCQA PSV", "https://www.ncqa.org/modernizing-data-validation-for-hedis-the-evolving-role-of-primary-source-verification-psv/", false],
    S6: ["CMS-4201-F", "https://www.cms.gov/newsroom/fact-sheets/2024-medicare-advantage-and-part-d-final-rule-cms-4201-f", true],
    S7: ["OWASP LLM01", "https://genai.owasp.org/llmrisk/llm01-prompt-injection/", true],
    S8: ["NIST AI RMF", "https://www.nist.gov/itl/ai-risk-management-framework", true],
    S11: ["HHS minimum necessary", "https://www.hhs.gov/hipaa/for-professionals/privacy/guidance/minimum-necessary-requirement/index.html", true],
    T1: ["SNOMED CT", "https://www.snomed.org/what-is-snomed-ct", true],
    T2: ["LOINC", "https://loinc.org/", true],
    T3: ["RxNorm", "https://www.nlm.nih.gov/research/umls/rxnorm/index.html", true],
    T4: ["ICD-10-CM", "https://www.cms.gov/medicare/coding-billing/icd-10-codes", true],
    T5: ["CPT", "https://www.ama-assn.org/practice-management/cpt", true]
  };

  function esc(s) {
    return String(s).replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; });
  }
  function list(a) { return "<ul>" + a.map(function (x) { return "<li>" + esc(x) + "</li>"; }).join("") + "</ul>"; }
  function row(label, html) { return html ? "<dt>" + label + "</dt><dd>" + html + "</dd>" : ""; }

  function renderPanel(id) {
    var d = D[id];
    if (!d) return;
    var h = '<div class="bar" style="background:' + d.color + '"></div><div class="kind">' + esc(d.kind) + "</div><h3>" + esc(d.title) + "</h3><p>" + esc(d.summary) + "</p><dl>";
    if (d.components) h += row("Components", list(d.components));
    if (d.owner) h += row("Owner", esc(d.owner));
    if (d.reuse) h += row("Reuse metric", esc(d.reuse));
    if (d.usedBy) h += row("Used by", esc(d.usedBy));
    if (d.journeyAdds) h += row("What a journey adds", esc(d.journeyAdds));
    if (d.inputs) h += row("Inputs", esc(d.inputs));
    if (d.outputs) h += row("Outputs", esc(d.outputs));
    if (d.guarantees) h += row("Guarantees", list(d.guarantees));
    if (d.sla) h += row("SLA", esc(d.sla));
    if (d.consumers) h += row("Consumers", esc(d.consumers));
    if (d.path) h += row("Path", esc(d.path));
    if (d.cost) h += row("Cost driver", esc(d.cost));
    if (d.risk) h += row("Main risk", esc(d.risk));
    if (d.cites && d.cites.length) {
      h += row("Citations", '<span class="cites">' + d.cites.map(function (c) {
        var s = SOURCES[c];
        return '<a href="' + s[1] + '">[' + c + "] " + esc(s[0]) + "</a>" + (s[2] ? ' <span class="tag unv">UNVERIFIED</span>' : "");
      }).join("<br>") + "</span>");
    }
    h += "</dl>";
    var panel = document.getElementById("panel");
    panel.innerHTML = h;
    document.querySelectorAll("svg .clk").forEach(function (g) {
      g.classList.toggle("sel", g.getAttribute("data-detail") === id);
    });
  }

  document.querySelectorAll("svg .clk").forEach(function (g) {
    g.addEventListener("click", function () { renderPanel(g.getAttribute("data-detail")); });
    g.addEventListener("keydown", function (e) {
      if (e.key === "Enter" || e.key === " ") { e.preventDefault(); renderPanel(g.getAttribute("data-detail")); }
    });
  });

  /* ---------- calculator ---------- */
  var C = window.Calc;
  var $ = function (id) { return document.getElementById(id); };
  var money = new Intl.NumberFormat("en-US", { style: "currency", currency: "USD", maximumFractionDigits: 0 });
  var num = new Intl.NumberFormat("en-US", { maximumFractionDigits: 0 });
  var fixed = function (v, d) { return v.toFixed(d); };
  var inputs = Array.prototype.slice.call(document.querySelectorAll(".calc input[data-k]"));

  function setInputs(vals) {
    inputs.forEach(function (el) {
      var k = el.getAttribute("data-k"), s = parseFloat(el.getAttribute("data-scale") || "1");
      var v = vals[k] !== undefined ? vals[k] : C.DEFAULTS[k];
      el.value = String(Math.round((v / s) * 1e6) / 1e6);
    });
  }
  function readInputs() {
    var x = {}, bad = [];
    inputs.forEach(function (el) {
      var k = el.getAttribute("data-k"), s = parseFloat(el.getAttribute("data-scale") || "1");
      var raw = parseFloat(el.value);
      var ok = !isNaN(raw) && raw >= 0;
      var v = raw * s;
      if (/rate|ratio|discount|share/.test(k) && v > 1) ok = false;
      el.classList.toggle("bad", !ok);
      if (!ok) bad.push(k);
      x[k] = v;
    });
    return { x: x, bad: bad };
  }

  function render() {
    var r = readInputs();
    var err = $("err");
    if (r.bad.length) { err.textContent = "Check the highlighted inputs: values must be non-negative, and percentages between 0 and 100."; return; }
    err.textContent = "";
    var x = r.x, t;
    try { t = C.tokenCosts(x); } catch (e) { err.textContent = e.message; return; }

    $("kpis").innerHTML =
      '<div class="kpi main"><div class="v">' + money.format(t.routed_filtered_total) + '</div><div class="l">Routed, after dedupe and page filtering (one pass)</div></div>' +
      '<div class="kpi"><div class="v">' + money.format(t.cost_per_million_documents) + '</div><div class="l">per 1M documents</div></div>' +
      '<div class="kpi"><div class="v">' + fixed(t.volume_reduction_factor, 1) + 'x</div><div class="l">volume reduction (filtering)</div></div>' +
      '<div class="kpi"><div class="v">' + fixed(t.price_reduction_factor, 1) + 'x</div><div class="l">lower price per token (routing; blended $' + fixed(t.blended_price_per_1m_input, 2) + " per 1M)</div></div>" +
      '<div class="kpi"><div class="v">' + fixed(t.large_share_of_routed * 100, 0) + '%</div><div class="l">of routed spend is the large model: the escalation dial</div></div>';

    var rows = [["All on the large model", "all_large"], ["All on the open-weight model", "all_open_weight"], ["Routed (open-weight first, escalate)", "routed"]];
    var h = '<thead><tr><th>Strategy</th><th class="num">Raw volume<br><small>no dedupe, no filtering</small></th><th class="num">Filtered volume<br><small>' + fixed(x.dedupe_rate * 100, 0) + "% dedupe, " + fixed(x.filter_ratio * 100, 0) + "% filtered</small></th></tr></thead><tbody>";
    rows.forEach(function (p) {
      var b = p[1] === "routed" ? " style=\"font-weight:600\"" : "";
      h += "<tr" + b + "><td>" + p[0] + '</td><td class="num">' + money.format(t.raw[p[1]]) + '</td><td class="num">' + money.format(t.filtered[p[1]] + (p[1] === "routed" ? t.prefix_overhead : 0)) + "</td></tr>";
    });
    $("matrix").innerHTML = h + "</tbody>";

    var tokensM = (t.input_tokens_filtered + t.processed_documents * x.output_tokens_per_doc) / 1e6;
    $("fx").textContent =
      "processed documents = documents × (1 − dedupe) = " + num.format(t.processed_documents) + "\n" +
      "input tokens (filtered) = processed × tokens per doc × (1 − filter) = " + num.format(t.input_tokens_filtered) + "\n" +
      "tokens priced (M) = (input + output) ÷ 1,000,000 = " + num.format(tokensM) + "\n" +
      "open-weight cost = tokens × open price, on every processed document = " + money.format(t.filtered.routed_open_part) + "\n" +
      "large-model cost = escalation × tokens × large price × (1 − batch discount) = " + money.format(t.filtered.routed_large_part) + "\n" +
      "routed = open-weight + large-model" + (t.prefix_overhead ? " + repeated-prefix overhead " + money.format(t.prefix_overhead) : "") + " = " + money.format(t.routed_filtered_total) + "\n" +
      "blended price per 1M input tokens = open + escalation × large = $" + fixed(t.blended_price_per_1m_input, 2) + "\n" +
      "volume reduction = raw input ÷ filtered input = " + fixed(t.volume_reduction_factor, 2) + "x\n" +
      "price reduction = large price ÷ blended price = " + fixed(t.price_reduction_factor, 2) + "x";

    /* 1. preview */
    var batchDocs = parseFloat($("pv-docs").value) * 1e6, thr = parseFloat($("pv-thr").value);
    var est = 0;
    if (!isNaN(batchDocs) && !isNaN(thr) && batchDocs >= 0 && thr >= 0) {
      var bx = Object.assign({}, x, { documents: batchDocs });
      var p = C.preview(bx, thr);
      est = p.estimate;
      $("pv-out").innerHTML = "Estimate for this batch: <b>" + money.format(p.estimate) + "</b>. " +
        (p.requires_approval ? '<span class="status block">Approval required</span> (above ' + money.format(thr) + ")" : '<span class="status ok">Within threshold</span> (' + money.format(thr) + ")");
    }
    /* 2. alerts */
    var warn = parseFloat($("al-warn").value) / 100;
    var pend = [est, est, est];
    for (var i = 0; i < 3; i++) {
      var b = parseFloat($("al-b" + i).value), s = parseFloat($("al-s" + i).value);
      var out = $("al-o" + i);
      if (!(b > 0) || isNaN(s) || s < 0 || isNaN(warn)) { out.textContent = "check inputs"; continue; }
      var st = C.budgetStatus(s, pend[i], b, warn);
      out.innerHTML = '<span class="status ' + st.status + '">' + st.status.toUpperCase() + "</span> " + fixed(st.fraction * 100, 0) + "% of budget";
    }
    /* 3. forecast */
    var nd = parseFloat($("fc-new").value) * 1e6, re = parseFloat($("fc-re").value) / 100, bf = parseInt($("fc-bf").value, 10);
    if (!isNaN(nd) && !isNaN(re) && bf >= 1) {
      var f = C.forecastMonthly(x, nd, re, bf, 12);
      var max = Math.max.apply(null, f.months), w = 300, hh = 90, bw = w / 12;
      var svg = '<svg viewBox="0 0 ' + w + " " + (hh + 16) + '" role="img" aria-label="Monthly forecast bars" style="width:100%;height:auto">';
      f.months.forEach(function (v, m) {
        var bh = max ? (v / max) * hh : 0;
        svg += '<rect x="' + (m * bw + 2) + '" y="' + (hh - bh) + '" width="' + (bw - 4) + '" height="' + bh + '" fill="#1f7a8c"><title>Month ' + (m + 1) + ": " + money.format(v) + "</title></rect>" +
          '<text x="' + (m * bw + bw / 2) + '" y="' + (hh + 12) + '" font-size="8" text-anchor="middle" fill="#52607a">' + (m + 1) + "</text>";
      });
      $("fc-chart").innerHTML = svg + "</svg>";
      $("fc-out").innerHTML = "Backfill " + money.format(f.backfill) + " over " + bf + " months; steady state " + money.format(f.steady_per_month) + " per month (" + money.format(f.steady_per_month * 12) + " per year). 12-month total: <b>" + money.format(f.total) + "</b>.";
    }
  }

  document.querySelectorAll(".calc input, .gov input").forEach(function (el) { el.addEventListener("input", render); });
  $("reset").addEventListener("click", function () { setInputs(C.DEFAULTS); render(); });
  $("preset-brief").addEventListener("click", function () { setInputs(Object.assign({}, C.DEFAULTS, C.BRIEF_PRESET)); render(); });
  setInputs(C.DEFAULTS);
  render();
})();
