import type { Finding } from "./schema";
import { live, related } from "./scope";
import type { Review } from "./core";

export const EXTENDED_CATEGORIES = [
  "Project objective",
  "Target audience",
  "Deliverables",
  "Functional requirements",
  "Non-functional requirements",
  "Pages and screens",
  "Design preferences",
  "Technology constraints",
  "Integrations",
  "Content ownership",
  "Budget",
  "Deadline",
  "Dependencies",
  "Revision policy",
  "Acceptance criteria",
  "Maintenance expectations",
  "Explicit exclusions",
] as const;

export type ExtendedCategory = (typeof EXTENDED_CATEGORIES)[number];

export const UNIFIED_STATES = [
  "confirmed",
  "unclear",
  "missing",
  "assumption",
  "conflict",
  "excluded",
  "needs_review",
] as const;

export type UnifiedState = (typeof UNIFIED_STATES)[number];

export const UNIFIED_LABELS: Record<UnifiedState, string> = {
  confirmed: "Confirmed",
  unclear: "Unclear",
  missing: "Missing",
  assumption: "Assumption",
  conflict: "Conflict",
  excluded: "Excluded",
  needs_review: "Needs review",
};

export function unifiedState(f: Finding): UnifiedState {
  if (f.conflict_group) return "conflict";
  if (
    f.evidence_state === "ambiguous" ||
    f.evidence_state === "stale" ||
    f.edited_by_user
  ) {
    return "needs_review";
  }
  if (f.provenance === "builder" && f.status === "confirmed")
    return "assumption";
  if (f.status === "missing") return "missing";
  if (f.polarity === "exclude" && f.status === "confirmed") return "excluded";
  return f.status;
}

export function extendedCategory(f: Finding): ExtendedCategory {
  if (f.polarity === "exclude") return "Explicit exclusions";
  if (f.condition) return "Dependencies";
  const s = f.statement;
  if (
    /\b(?:revisions?|rounds? of feedback|iterations?|changes after delivery)\b/i.test(
      s,
    )
  ) {
    return "Revision policy";
  }
  if (
    /\b(?:maintenance|support after|warranty|sla|ongoing updates?|bug fixes after)\b/i.test(
      s,
    )
  ) {
    return "Maintenance expectations";
  }
  if (
    /\b(?:razorpay|stripe|paypal|api|webhook|csv|analytics|integration|integrate|gateway|email|sms|crm)\b/i.test(
      s,
    )
  ) {
    return "Integrations";
  }
  if (
    /\b(?:android|ios|react|python|figma|wordpress|shopify|hosting|aws|tech stack)\b/i.test(
      s,
    )
  ) {
    return "Technology constraints";
  }
  if (
    /\b(?:fast|scalable|accessible|wcag|bilingual|multilingual|responsive|seo|secure|security|performance|uptime)\b/i.test(
      s,
    )
  ) {
    return "Non-functional requirements";
  }
  if (
    /\b(?:students?|customers?|visitors?|patients?|chefs?|staff|admins?|users?|audience|target group|elderly|parents?)\b/i.test(
      s,
    )
  ) {
    return "Target audience";
  }
  if (
    /\b(?:one-page|landing page|pages?|screens?|dashboard|kiosk|portal|homepage|checkout page)\b/i.test(
      s,
    )
  ) {
    return "Pages and screens";
  }
  if (f.category === "Commercial") return "Budget";
  if (f.category === "Timeline") return "Deadline";
  if (f.category === "Content") return "Content ownership";
  if (f.category === "Acceptance") return "Acceptance criteria";
  if (f.category === "Objective") return "Project objective";
  if (f.category === "Design") return "Design preferences";
  if (f.category === "Features") return "Functional requirements";
  return "Deliverables";
}

const ambiguityRules: [RegExp, string][] = [
  [
    /\b(?:asap|soon|urgent|quickly|jaldi)\b/i,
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
    /\b(?:maybe|might|perhaps|possibly|could|later|optional|eventually|if possible|tbd|tentative|unsure|undecided|shayad|baad mein)\b/i,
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

export function subtypeTag(f: Finding): string | null {
  const ext = extendedCategory(f);
  const baseMap: Record<Finding["category"], ExtendedCategory> = {
    Objective: "Project objective",
    Deliverables: "Deliverables",
    Features: "Functional requirements",
    Content: "Content ownership",
    Design: "Design preferences",
    Timeline: "Deadline",
    Commercial: "Budget",
    Acceptance: "Acceptance criteria",
  };
  if (ext === baseMap[f.category] || ext === "Explicit exclusions") return null;
  return ext;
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
      seen.add("cond:" + f.id);
      out.push({
        blocker: f,
        targets: related(state, f).filter(
          (t) => !!t.conflict_group && t.conflict_group === f.conflict_group,
        ),
        kind: "verified",
        reason: "Conditional wording limits when this commitment applies.",
      });
    }
  }

  for (const f of rows) {
    if (f.status === "confirmed" && !f.conflict_group) continue;
    if (seen.has("cond:" + f.id)) continue;
    const targets = related(state, f).filter(
      (t) => !f.conflict_group || f.conflict_group === t.conflict_group,
    );
    if (!targets.length) continue;
    out.push({
      blocker: f,
      targets,
      kind: f.conflict_group ? "verified" : "suggested",
      reason: f.conflict_group
        ? "Contradictory statements block quoting until resolved."
        : f.decision_key === "photo_date"
          ? "Confirm photo delivery before scheduling layout and launch."
          : "Suggested technical dependency based on shared scope topic.",
    });
  }

  return out;
}
