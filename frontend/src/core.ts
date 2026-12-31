import type { Finding, Evidence } from "./schema";
export const uid = () => crypto.randomUUID();
export function anchor(
  text: string,
  start: number,
  end: number,
  source_id = "original",
): Evidence {
  return {
    quote: text.slice(start, end),
    prefix: text.slice(Math.max(0, start - 24), start),
    suffix: text.slice(end, end + 24),
    start,
    end,
    source_id,
  };
}
export function finding(
  e: Evidence | undefined,
  patch: Partial<Finding> = {},
): Finding {
  return {
    id: uid(),
    status: "confirmed",
    category: "Deliverables",
    statement: e?.quote || "",
    approval: "pending",
    actor: "unknown",
    quantity: "",
    phase: "",
    dates: [],
    condition: "",
    polarity: "include",
    decision_key: uid(),
    conflict_group: "",
    edited_by_user: false,
    evidence: e ? [e] : [],
    evidence_state: e ? "exact" : "none",
    provenance: e ? "client_original" : "builder",
    ...patch,
  };
}
export const verified = (f: Finding) =>
  f.status === "confirmed" &&
  f.evidence_state === "exact" &&
  f.provenance !== "builder" &&
  !f.edited_by_user &&
  f.evidence.length > 0 &&
  !f.conflict_group &&
  !f.condition;
export type Edit = { base: string; value: string };
export type Review = {
  items: Finding[];
  edits: Record<string, Edit>;
  order: string[];
  replies: Record<string, string>;
  codes?: Record<string, string>;
};
export const blank = (): Review => ({
  items: [],
  edits: {},
  order: [],
  replies: {},
  codes: {},
});
