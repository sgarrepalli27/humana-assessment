/* Token-cost calculator core. Plain JavaScript, no dependencies.
 * Mirrors src/evidence_demo/cost.py (token_costs, preview, budget_status, forecast_monthly).
 * tests/test_site.py checks both against assets/calc_vectors.json, which Python generates.
 * Keys are snake_case on purpose so they match the Python inputs one for one.
 *
 * Routing rule: the open-weight model reads every processed document; escalated documents
 * are read again by the large model, so both passes are charged.
 */
(function (root, factory) {
  if (typeof module === "object" && module.exports) module.exports = factory();
  else root.Calc = factory();
})(typeof self !== "undefined" ? self : this, function () {
  "use strict";
  var M = 1000000;

  /* v3 base case. Equal to CostInputs() in cost.py. */
  var DEFAULTS = {
    documents: 300000000,
    tokens_per_doc: 100000,
    output_tokens_per_doc: 1000,
    dedupe_rate: 0.3,
    filter_ratio: 0.6,
    escalation_rate: 0.1,
    large_price: 5.0,
    open_price: 0.25,
    large_batch_discount: 0.0,
    calls_per_doc: 0.0,
    prefix_tokens: 2000,
    cache_hit_rate: 0.0,
    cached_price_share: 0.1
  };

  /* The brief's assumption values A1-A8 where they differ from the v3 defaults. */
  var BRIEF_PRESET = { dedupe_rate: 0.3, filter_ratio: 0.85, escalation_rate: 0.15, output_tokens_per_doc: 2000 };

  function withDefaults(x) {
    var out = {};
    Object.keys(DEFAULTS).forEach(function (k) { out[k] = x && x[k] !== undefined ? x[k] : DEFAULTS[k]; });
    return out;
  }

  function validate(x) {
    ["dedupe_rate", "filter_ratio", "escalation_rate", "large_batch_discount", "cache_hit_rate", "cached_price_share"]
      .forEach(function (k) {
        if (!(x[k] >= 0 && x[k] <= 1)) throw new Error(k + " must be between 0 and 1, got " + x[k]);
      });
    ["documents", "tokens_per_doc", "output_tokens_per_doc", "large_price", "open_price", "calls_per_doc", "prefix_tokens"]
      .forEach(function (k) {
        if (!(x[k] >= 0)) throw new Error(k + " must be non-negative");
      });
  }

  function tokenCosts(input) {
    var x = withDefaults(input);
    validate(x);
    var processed = x.documents * (1 - x.dedupe_rate);
    var rawIn = x.documents * x.tokens_per_doc;
    var rawOut = x.documents * x.output_tokens_per_doc;
    var filtIn = processed * x.tokens_per_doc * (1 - x.filter_ratio);
    var filtOut = processed * x.output_tokens_per_doc;
    var largeEff = x.large_price * (1 - x.large_batch_discount);

    function strategies(tin, tout) {
      var tokens = (tin + tout) / M;
      var openCost = tokens * x.open_price;
      var largeCost = x.escalation_rate * tokens * largeEff;
      return {
        all_large: tokens * x.large_price,
        all_open_weight: openCost,
        routed: openCost + largeCost,
        routed_open_part: openCost,
        routed_large_part: largeCost
      };
    }

    var raw = strategies(rawIn, rawOut);
    var filt = strategies(filtIn, filtOut);
    var prefix = 0.0;
    var blended = x.open_price + x.escalation_rate * largeEff;
    if (x.calls_per_doc > 0) {
      var prefixTokens = (processed * x.calls_per_doc * x.prefix_tokens) / M;
      var factor = 1 - x.cache_hit_rate * (1 - x.cached_price_share);
      prefix = prefixTokens * blended * factor;
    }
    var routedTotal = filt.routed + prefix;
    return {
      inputs: x,
      processed_documents: processed,
      input_tokens_raw: rawIn,
      input_tokens_filtered: filtIn,
      volume_reduction_factor: filtIn ? rawIn / filtIn : Infinity,
      blended_price_per_1m_input: blended,
      price_reduction_factor: x.large_price / (x.open_price + x.escalation_rate * largeEff),
      raw: raw,
      filtered: filt,
      prefix_overhead: prefix,
      routed_filtered_total: routedTotal,
      large_share_of_routed: filt.routed ? filt.routed_large_part / filt.routed : 0.0,
      cost_per_million_documents: x.documents ? routedTotal / (x.documents / M) : 0.0
    };
  }

  function preview(input, threshold) {
    var estimate = tokenCosts(input).routed_filtered_total;
    return { estimate: estimate, approval_threshold: threshold, requires_approval: estimate > threshold };
  }

  function budgetStatus(spent, pending, budget, warn) {
    if (warn === undefined) warn = 0.8;
    if (!(budget > 0)) throw new Error("budget must be positive");
    var projected = spent + pending;
    var fraction = projected / budget;
    var status = projected > budget ? "block" : fraction >= warn ? "warn" : "ok";
    return { projected: projected, fraction: fraction, status: status };
  }

  function forecastMonthly(input, newDocsPerYear, reextractShare, backfillMonths, horizon) {
    if (newDocsPerYear === undefined) newDocsPerYear = 73000000;
    if (reextractShare === undefined) reextractShare = 0.2;
    if (backfillMonths === undefined) backfillMonths = 6;
    if (horizon === undefined) horizon = 12;
    if (backfillMonths < 1) throw new Error("backfill_months must be at least 1");
    var x = withDefaults(input);
    var routed = tokenCosts(x).routed_filtered_total;
    var perDoc = routed / x.documents;
    var steady = ((newDocsPerYear + reextractShare * x.documents) * perDoc) / 12;
    var months = [], total = 0;
    for (var m = 0; m < horizon; m++) {
      var v = (m < backfillMonths ? routed / backfillMonths : 0.0) + steady;
      months.push(v);
      total += v;
    }
    return { backfill: routed, steady_per_month: steady, months: months, total: total };
  }

  return {
    DEFAULTS: DEFAULTS, BRIEF_PRESET: BRIEF_PRESET, tokenCosts: tokenCosts, preview: preview,
    budgetStatus: budgetStatus, forecastMonthly: forecastMonthly
  };
});
