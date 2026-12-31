import type { Finding } from "./schema";
import { questions, approveReply, replyChanges } from "./analysis";
import { anchor, uid, verified, type Review } from "./core";

export const live = (s: Review) =>
  s.items.filter((f) => f.approval !== "rejected");
export function readiness(s: Review) {
  const rows = live(s).filter(
    (f) => f.provenance !== "builder" || f.status === "missing",
  );
  const groups: [string, number, Finding[]][] = [
    [
      "Objective and deliverables",
      20,
      rows.filter((f) => ["Objective", "Deliverables"].includes(f.category)),
    ],
    [
      "Functionality",
      20,
      rows.filter((f) => f.category === "Features" && f.polarity === "include"),
    ],
    [
      "Budget and deadline",
      15,
      rows.filter((f) => ["Commercial", "Timeline"].includes(f.category)),
    ],
    [
      "Ownership and dependencies",
      10,
      rows.filter((f) => f.category === "Content"),
    ],
    ["Acceptance", 15, rows.filter((f) => f.category === "Acceptance")],
    [
      "Constraints and exclusions",
      10,
      rows.filter((f) => f.polarity === "exclude" || f.category === "Design"),
    ],
    ["Conflict resolution", 10, rows.filter((f) => f.conflict_group)],
  ];
  const parts = groups
    .filter((g) => g[2].length)
    .map(([name, weight, items]) => ({
      name,
      weight,
      items,
      open: items.filter((f) => !verified(f)),
    }));
  const total = parts.reduce((n, g) => n + g.weight, 0);
  const score = total
    ? Math.round(
        (parts.reduce(
          (n, g) => n + g.weight * (1 - g.open.length / g.items.length),
          0,
        ) *
          100) /
          total,
      )
    : 0;
  return {
    score,
    parts,
    blockers: questions(s).filter((q) => q.priority === 0),
  };
}
const targets: Record<string, RegExp> = {
  booking_method:
    /\b(instant|automatically|manually|approve|approval|staff confirm)\b/i,
  availability: /\b(hours?|slots?|weekdays?|weekends?)\b/i,
  budget: /\b(budget|price|cost|inr|usd)\b|[₹$£€]/i,
  deadline: /\b(launch|deadline|deliver|due|by \d|finish)\b/i,
  text_owner: /\b(text|copy|copywriting)\b/i,
  acceptance: /\b(accepted|sign.off|done when|complete when)\b/i,
  design: /\b(style|colour|color|reference|design|font)\b/i,
  provider: /stripe|paypal|razorpay/i,
  reminders: /reminders?/i,
};
export function proposals(state: Review, reply: string) {
  const source = uid();
  return questions(state).flatMap((q) => {
    const target = q.rows[0];
    const regex = Object.hasOwn(targets, q.key) ? targets[q.key] : null;
    if (!regex || q.rows.some((r) => r.conflict_group)) return [];
    const matches = [...reply.matchAll(/[^\n.!?]+(?:[.!?]|$)/g)].filter((m) =>
      regex.test(m[0]),
    );
    if (matches.length !== 1) return [];
    const m = matches[0],
      a = m.index + m[0].length - m[0].trimStart().length;
    const e = anchor(reply, a, m.index + m[0].trimEnd().length, source);
    const check = replyChanges(state.items, target, e);
    if (
      !verified(check.answer) ||
      check.clashes.length ||
      e.quote.includes("?")
    )
      return [];
    return [{ target, e }];
  });
}
export function resolve(
  s: Review,
  text: string,
  answers: ReturnType<typeof proposals>,
) {
  return answers.reduce(
    (prev, { target, e }) => approveReply(prev, target, e, text),
    s,
  );
}
export function related(state: Review, f: Finding) {
  const link: Record<string, RegExp> = {
    booking_method: /booking|appointment|reservation/i,
    availability: /booking|appointment|reservation/i,
    provider: /payment|checkout/i,
    text_owner: /website|page|launch/i,
  };
  const re = Object.hasOwn(link, f.decision_key)
    ? link[f.decision_key]
    : undefined;
  return live(state).filter(
    (r) =>
      r.id !== f.id &&
      (r.decision_key === f.decision_key || re?.test(r.statement)),
  );
}
export function projectBrief(title: string, s: Review) {
  const approved = live(s).filter(
    (f) => verified(f) && f.approval === "approved",
  );
  const groups = new Map<string, string[]>();
  for (const f of approved) {
    const heading =
      f.polarity === "exclude"
        ? "Out of scope"
        : f.actor === "client"
          ? "Client responsibilities"
          : f.category;
    const value =
      s.edits["brief:" + f.id]?.value ??
      s.edits["list:" + f.id]?.value ??
      f.statement;
    groups.set(heading, [...(groups.get(heading) ?? []), value]);
  }
  const list = (v: string[]) =>
    v.map((x) => "- " + x).join("\n") || "To be confirmed";
  const pending = live(s).filter(
    (f) => verified(f) && f.approval === "pending",
  );
  return [
    "# " + title,
    "## Review status\n" +
      approved.length +
      " approved · " +
      pending.length +
      " awaiting approval",
    "## Executive summary\n" +
      (groups.get("Objective")?.[0] ??
        groups.get("Deliverables")?.[0] ??
        "To be confirmed"),
    ...[...groups].map(([k, v]) => "## " + k + "\n" + list(v)),
    "## Awaiting approval\n" + list(pending.map((f) => f.statement)),
    "## Proposals\n" +
      list(
        live(s)
          .filter((f) => f.provenance === "builder" && f.status !== "missing")
          .map((f) => f.statement),
      ),
    "## Open questions\n" +
      list(questions(s).map((q) => s.edits["q:" + q.key]?.value ?? q.label)),
  ].join("\n\n");
}
