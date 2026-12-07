/* Detail-panel content for the architecture section. Synthetic and illustrative.
 * Labels: [Proposed] = a target to calibrate; [Assumption] = stated input; UNVERIFIED = not confirmed against the source.
 * Citation ids refer to the source list in section 13.
 */
window.OVERVIEW = {
  details: {
    "layer-intake": {
      kind: "Layer 1", title: "Intake", color: "#2b5d8a",
      summary: "Receives every document and event once, registers it, and decides how it will be read. Nothing reaches the data layer without a registered identity and a format class.",
      components: [
        "Trigger manager: streaming (ADT events), daily file drops (claims, labs, fills), backlog loads",
        "Streaming and file ingestion with retry and quarantine",
        "Document registry: document id, SHA-256, source, received time (exact duplicates stop here)",
        "Multimodal router: digital text, OCR, vision model, structured (no model), transcript",
        "Format and quality classifier (scan quality, language, page count)"
      ],
      owner: "Intake platform lead (platform team)",
      reuse: "Share of new sources onboarded by configuration only, with no new code [Proposed]",
      usedBy: "Heart failure, knee/hip, CBP: all three read through the same intake",
      journeyAdds: "Nothing. A new journey subscribes to existing sources; a new source is added once for all journeys.",
      cites: ["S7"], links: ["route-digital", "iface-1"]
    },
    "layer-data": {
      kind: "Layer 2", title: "Data and knowledge", color: "#1f7a8c",
      summary: "Turns registered documents into facts that each link back to their source page, places them on one member timeline, and holds the measure specifications as versioned, cited knowledge.",
      components: [
        "Near-duplicate and version resolution (a changed number blocks a merge)",
        "Page and section triage before any model call",
        "Terminology service: ICD-10-CM, SNOMED CT, LOINC, RxNorm, CPT with code-set versions",
        "Evidence store: every fact links to document, page and quote span, with effective date and status (provisional or final)",
        "Member timeline across records, ADT, pharmacy, calls, claims, labs, with source-authority rules for conflicts",
        "Knowledge units: measure specifications and pathways as small, versioned, cited records"
      ],
      owner: "Data and knowledge lead (platform team)",
      reuse: "Fields in the shared catalog consumed by two or more journeys [Proposed]",
      usedBy: "Heart failure, knee/hip, CBP: journeys subscribe to catalog fields (for example most recent BP with setting)",
      journeyAdds: "Catalog fields only when no existing field serves the journey (the second-use rule, section 9).",
      cites: ["T1", "T2", "T3", "T4", "T5", "S1"], links: ["iface-1", "iface-2", "iface-4"]
    },
    "layer-intel": {
      kind: "Layer 3", title: "Intelligence", color: "#3b4f9a",
      summary: "Proposes facts and signals; deterministic rules and people decide. Models never close a regulated gap on their own.",
      components: [
        "Model inference platform: open-weight model by default, large-model escalation, verification before a value is accepted",
        "Agent harness: orchestrates multi-step reads inside a sandbox, with schema-constrained output and no write access to PHI stores",
        "Forecasting and decisioning: early-signal and risk models, calibrated, with abstention",
        "Rules engine for regulated logic: versioned, deterministic (for example CBP), every input cited"
      ],
      owner: "Intelligence platform lead (ML and LLM operations with evaluation)",
      reuse: "Share of decisions served by platform models and rule packs; time to add a rule pack [Proposed]",
      usedBy: "Heart failure (signals), knee/hip (pathway signals), CBP (rules)",
      journeyAdds: "Signals and rules specific to the journey. The model platform and the rules engine are shared.",
      cites: ["S1", "S6", "S7", "S8"], links: ["iface-2", "iface-3"]
    },
    "layer-action": {
      kind: "Layer 4", title: "Action", color: "#5a7d3a",
      summary: "Puts the right evidence in front of the right person at the right time, and captures what they did so the system learns.",
      components: [
        "Member notifications by stated preference (email or mobile app), with language and channel respected",
        "Alerts inside care-team workflow tools, each quoting the source line and page",
        "Review queues and an evidence viewer for exceptions",
        "Outcome feedback loop: accept, correct, dismiss, and outcome events (visit completed, reading recorded)"
      ],
      owner: "Action product lead with the clinical lead",
      reuse: "New journeys launched on existing channels and queues without new integrations [Proposed]",
      usedBy: "Heart failure (nurse worklist), knee/hip (pathway outreach), CBP (gap alerts for the care team)",
      journeyAdds: "The workflow, the message, and which person acts. A person decides on anything affecting care or coverage.",
      cites: ["S6"], links: ["iface-3", "iface-4"]
    },
    "layer-trust": {
      kind: "Across all layers", title: "Trust and governance", color: "#475569",
      summary: "Controls that apply at every interface, not a stage at the end. Every interface writes to the audit trail.",
      components: [
        "PHI controls: minimum necessary, role-based access, access logging",
        "Audit trail and audit packets (closed gap, fact, source page)",
        "Evaluation: gold sets, precision and recall with exact intervals, drift checks",
        "Model risk management: model and prompt registry, change control, rollback",
        "Prompt-injection controls for document content (quarantine, no instructions followed from data)",
        "Cost governance: token preview, budgets and forecast (section 12)"
      ],
      owner: "Governance lead with the evaluation lead; privacy, security and compliance partners",
      reuse: "Share of facts and decisions carrying full provenance (target 100%) [Proposed]",
      usedBy: "All journeys",
      journeyAdds: "Journey-specific evaluation sets and a clinical safety sign-off for member-facing text.",
      cites: ["S5", "S6", "S7", "S8", "S11"], links: []
    },
    "iface-1": {
      kind: "Interface I1", title: "Intake to Data: the document envelope", color: "#2b5d8a",
      summary: "Contract: what the data layer receives, and what it can rely on without checking.",
      inputs: "A source file or event plus source metadata (system, member key, document type if known).",
      outputs: "Registered document: document id, SHA-256, source, received time, format class, routed text or page images, or structured rows.",
      guarantees: ["No unregistered document passes", "Exact duplicates are already removed", "A format class is set; low-confidence OCR is flagged, not hidden", "Member key present or the item is quarantined"],
      sla: "Targets [Proposed]: ADT events in 5 minutes; daily claims, labs and fills by next morning; records within days of receipt (latency classes A9).",
      consumers: "Data and knowledge layer",
      cites: [], links: ["layer-intake", "layer-data"]
    },
    "iface-2": {
      kind: "Interface I2", title: "Data to Intelligence: evidence-linked facts and the member timeline", color: "#1f7a8c",
      summary: "Contract: the only way models and rules see member information.",
      inputs: "Registered documents and structured rows.",
      outputs: "Facts with document id, page, quote span, effective date, code system and version, confidence, status (provisional or final); member timeline queries.",
      guarantees: ["Every fact carries its source", "Coded terms carry the code-set version", "Source-authority rules resolve conflicts, and the rejected reading stays visible", "Models receive one page or section at a time (minimum necessary)"],
      sla: "Targets [Proposed]: document to facts within 24 hours; timeline query under 2 seconds at the 95th percentile.",
      consumers: "Model platform, rules engine, forecasting",
      cites: ["T1", "T2", "T3", "T4"], links: ["layer-data", "layer-intel"]
    },
    "iface-3": {
      kind: "Interface I3", title: "Intelligence to Action: the decision record", color: "#3b4f9a",
      summary: "Contract: what a person or a member message may be built from.",
      inputs: "Facts, rule-pack version, model and prompt versions.",
      outputs: "Decision or alert: member, type, evidence ids with quoted lines, rule version, confidence band, suggested action, decided by.",
      guarantees: ["Regulated logic comes only from versioned rules", "Each alert quotes its source line and page", "Suggestions only; a person decides on care or coverage", "Uncertain cases route to review, not to the member"],
      sla: "Targets [Proposed]: ADT-triggered alerts in 5 minutes; document-triggered alerts the same day the document is received.",
      consumers: "Care-team workflow, member notifications, review queues",
      cites: ["S6"], links: ["layer-intel", "layer-action"]
    },
    "iface-4": {
      kind: "Interface I4 (feedback)", title: "Action to Data: outcome and override events", color: "#5a7d3a",
      summary: "Contract: how what people do becomes labeled data and evidence.",
      inputs: "Accept, correct or dismiss actions; outcome events (visit completed, reading recorded, opt-out).",
      outputs: "Labeled examples for gold sets and fine-tuning; updated facts with reviewer and reason; outcome measures for evaluation.",
      guarantees: ["Every override keeps the original value, the new value, the reviewer and the reason", "Corrections never overwrite history", "Outcome events feed the measurement design, not only the models"],
      sla: "Target [Proposed]: nightly.",
      consumers: "Evidence store, evaluation, model risk management",
      cites: [], links: ["layer-action", "layer-data"]
    },
    "route-digital": {
      kind: "Multimodal route", title: "Digital PDF (about 45% of documents, A3)", color: "#2b5d8a",
      summary: "Read the embedded text layer; no OCR.",
      path: "Text layer, then layout check, then page triage, then the open-weight model.",
      cost: "Tokens only. Page triage is the main lever (A6).",
      risk: "Tables and columns can lose order; layout check flags them for the larger model.",
      cites: [], links: ["layer-intake"]
    },
    "route-scan": {
      kind: "Multimodal route", title: "Scanned or faxed image (about 35%, A3)", color: "#2b5d8a",
      summary: "OCR first; a vision model only when OCR confidence is low.",
      path: "Image, then OCR with layout, then OCR confidence check, then page triage, then the open-weight model. Low confidence or handwriting escalates to the vision model, then to a person if still low.",
      cost: "OCR compute plus tokens. A vision model is priced by the provider's published per-image rules (citation not yet added; UNVERIFIED).",
      risk: "Highest error rate and the largest human-review load; the format-mix control (section 6) will show this.",
      cites: [], links: ["layer-intake"]
    },
    "route-struct": {
      kind: "Multimodal route", title: "Structured feeds: claims, labs, fills, ADT (about 15%, A3)", color: "#2b5d8a",
      summary: "No model. Map the schema and the terminology.",
      path: "Parse, then validate against schema, then map to standard codes (ICD-10-CM, LOINC, RxNorm, CPT), then write facts with the feed as the source.",
      cost: "Compute only; no tokens.",
      risk: "Code-mapping errors and late-arriving corrections; claims lag by weeks (A10), so ADT and pharmacy are the early signals.",
      cites: ["T1", "T2", "T3", "T4", "T5"], links: ["layer-intake"]
    },
    "route-audio": {
      kind: "Multimodal route", title: "Audio-derived transcripts (about 5%, A3)", color: "#2b5d8a",
      summary: "Speech-to-text happens upstream; the transcript is text.",
      path: "Transcript, then page triage (by call segment), then the open-weight model. Member-reported values follow the measure's rules (for example, a manual-cuff reading reported on a call is not an eligible CBP reading).",
      cost: "Tokens; speech-to-text priced separately.",
      risk: "Transcription errors on numbers and names; every extracted value must quote the transcript line.",
      cites: ["S3"], links: ["layer-intake"]
    }
  }
};
