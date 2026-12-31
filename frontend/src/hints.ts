import type { Finding } from "./schema";
import { live, related } from "./scope";
import type { Review } from "./core";

const ambiguityRules: [RegExp, string][] = [
  [
    /\b(?:asap|soon|urgent|quickly)\b/i,
    "Gives no calendar deadline or milestone date.",
  ],
  [
    /\bnext (?:monday|tuesday|wednesday|thursday|friday|saturday|sunday)\b/i,
    "Relative weekday depends on the reference date and timezone.",
  ],
  [
    /\b(?:modern|beautiful|stylish|professional|clean|nice|premium)\b/i,
    "Subjective visual wording — ask for 2–3 reference examples.",
  ],
  [
    /\b(?:simple|user[ -]?friendly)\b/i,
    "Subjective usability term — confirm target tasks and user expectations.",
  ],
  [
    /\b(?:fast|scalable)\b/i,
    "Non-functional target without measurable numbers (load, latency, users).",
  ],
  [
    /\b(?:cheap|affordable|flexible budget)\b/i,
    "Gives no budget range or currency.",
  ],
  [
    /\b(?:similar to [a-z]+|like (?:instagram|amazon|uber|airbnb|whatsapp|youtube|netflix|spotify|shopify))\b/i,
    "Broad product comparison — list the exact features required for launch.",
  ],
  [
    /\b(?:maybe|might|perhaps|possibly|could|later|optional|eventually|if possible|tbd|tentative|unsure|undecided)\b/i,
    "Tentative or future wording — confirm whether it belongs in launch scope.",
  ],
  [
    /\b(?:as required|standard features)\b/i,
    "Open-ended phrase — list concrete deliverables before quoting.",
  ],
];

export function ambiguityReason(statement: string): string | null {
  for (const [pattern, reason] of ambiguityRules) {
    if (pattern.test(statement)) return reason;
  }
  if (statement.includes("?")) {
    return "Phrased as a question rather than a confirmed requirement.";
  }
  return null;
}

const subtypeRules: [RegExp, string][] = [
  [
    /\b(?:students?|customers?|visitors?|patients?|chefs?|staff|admins?|users?|audience|clients?)\b/i,
    "Target audience",
  ],
  [
    /\b(?:one-page|landing page|pages?|screens?|dashboard|kiosk|portal|homepage)\b/i,
    "Pages & screens",
  ],
  [
    /\b(?:razorpay|stripe|paypal|api|webhook|csv|analytics|integration|integrate|gateway|email|sms)\b/i,
    "Integration",
  ],
  [
    /\b(?:android|ios|react|python|figma|accessible|wcag|bilingual|multilingual|mobile|responsive)\b/i,
    "Constraint / NFR",
  ],
  [
    /\b(?:revisions?|changes after|iterations?|rounds? of feedback)\b/i,
    "Revision policy",
  ],
  [
    /\b(?:maintenance|support after|hosting|updates?|warranty|sla)\b/i,
    "Maintenance",
  ],
];

export function subtypeTag(f: Finding): string | null {
  if (f.category === "Commercial" || f.category === "Timeline" || f.category === "Acceptance") {
    return null;
  }
  for (const [pattern, label] of subtypeRules) {
    if (pattern.test(f.statement)) return label;
  }
  return null;
}

export type DependencyRow = {
  blocker: Finding;
  targets: Finding[];
  kind: "verified" | "suggested";
  reason: string;
};

export function dependencyRows(state: Review): DependencyRow[] {
  const rows = live(state);
  const out: DependencyRow[] = [];
  const seen = new Set<string>();

  for (const f of rows) {
    if (f.condition && f.status !== "confirmed") {
      const key = "cond:" + f.id;
      seen.add(key);
      out.push({
        blocker: f,
        targets: related(state, f),
        kind: "verified",
        reason: "Conditional wording limits when this commitment applies.",
      });
    }
  }

  for (const f of rows) {
    if (f.status === "confirmed" && !f.conflict_group) continue;
    if (seen.has("cond:" + f.id)) continue;
    const targets = related(state, f);
    if (!targets.length) continue;
    out.push({
      blocker: f,
      targets,
      kind: f.conflict_group ? "verified" : "suggested",
      reason: f.conflict_group
        ? "Contradictory statements block quoting until resolved."
        : "Suggested technical dependency based on shared scope topic.",
    });
  }

  return out;
}
