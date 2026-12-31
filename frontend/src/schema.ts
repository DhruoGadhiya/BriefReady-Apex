import { z } from "zod";
export const categories = [
  "Objective",
  "Deliverables",
  "Features",
  "Content",
  "Design",
  "Timeline",
  "Commercial",
  "Acceptance",
] as const;
export const states = ["confirmed", "unclear", "missing"] as const;
export const schema = z.object({
  id: z.string(),
  category: z.enum(categories),
  statement: z.string().min(1),
  status: z.enum(states),
  polarity: z.enum(["include", "exclude"]),
  condition: z.string(),
  actor: z.enum(["client", "builder", "unknown"]),
  quantity: z.string(),
  phase: z.string(),
  dates: z.array(z.string()),
  decision_key: z.string(),
  conflict_group: z.string(),
  evidence: z.array(
    z.object({
      source_id: z.string(),
      quote: z.string().min(1),
      prefix: z.string(),
      suffix: z.string(),
      start: z.number().int().nonnegative(),
      end: z.number().int().positive(),
    }),
  ),
  evidence_state: z.enum(["exact", "ambiguous", "stale", "none"]),
  approval: z.enum(["pending", "approved", "rejected"]),
  provenance: z.enum(["client_original", "client_reply", "builder"]),
  edited_by_user: z.boolean(),
});
export type Finding = z.infer<typeof schema> & { coverage?: boolean };
export type Evidence = Finding["evidence"][number];
export const response = z.object({
  request_id: z.string(),
  source_revision: z.number(),
  mode: z.literal("ai"),
  model: z.string(),
  completeness: z.enum(["complete", "partial"]),
  rejected_count: z.number().int().nonnegative(),
  warnings: z.array(z.string()),
  records: z.array(schema),
});
