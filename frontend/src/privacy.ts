import { anchor } from "./core";
import type { Finding } from "./schema";
type Range = { start: number; end: number };
const patterns = [
  [
    "SECRET",
    /\b(?:api[_ -]?key|access[_ -]?token|password|passcode|secret|otp|bearer)\s*(?:is\s+|[:=]\s*|\s+)[^\s,;]+/gi,
  ],
  [
    "ID",
    /\b(?:[A-Z]{5}\d{4}[A-Z]|\d{4}[ -]\d{4}[ -]\d{4}|[A-Z]{4}0[A-Z0-9]{6})\b/gi,
  ],
  [
    "PRIVATE",
    /\b(?:full name|client name|contact name|address|account number|passport|upi id)\s*[:=]\s*[^;\n!?]{2,140}/gi,
  ],
  [
    "BUDGET",
    /\b(?:usd|eur|gbp|aed|cad|aud)\s*\d+(?:[.,]\d+)*(?:\s?(?:k|million|thousand)\b)?|\b\d+(?:[.,]\d+)*\s*(?:usd|eur|gbp|inr|rupees|dollars)\b/gi,
  ],
  ["EMAIL", /[\w.%+-]+@[\w.-]+\.[a-z]{2,}/gi],
  ["URL", /(?:https?:\/\/|www\.)[^\s<>]+(?<![.,;!?])/gi],
  [
    "BUDGET",
    /(?:₹|rs\.?|inr|\$|€|£)\s*\d+(?:[.,]\d+)*(?:\s?(?:k|lakh|crore|million|thousand)\b)?/gi,
  ],
  ["ID", /\b\d{12,}\b/g],
  ["PHONE", /(?<!\d)(?:\+?\d[\s().-]*){7,14}\d(?!\d)/g],
  ["ID", /\b\d{7,}\b/g],
] as const;
export function mask(source: string, enabled = true, custom: Range[] = []) {
  const ranges = custom
    .filter((r) => r.end > r.start)
    .map((r) => ({ ...r, type: "PRIVATE" as string }));
  if (enabled)
    for (const [type, pattern] of patterns)
      for (const m of source.matchAll(pattern)) {
        ranges.push({ start: m.index, end: m.index + m[0].length, type });
      }
  ranges.sort((a, b) => a.start - b.start || b.end - a.end);
  const merged: typeof ranges = [];
  for (const r of ranges) {
    const last = merged.at(-1);
    if (last && last.end > r.start) {
      last.end = Math.max(last.end, r.end);
      if (r.type === "PRIVATE") last.type = r.type;
    } else merged.push({ ...r });
  }
  const offsets = new Map<number, number>([[0, 0]]);
  const tokens = new Map<string, string>();
  let text = "",
    i = 0;
  function copy(until: number) {
    while (i < until) {
      text += source[i++];
      offsets.set(text.length, i);
    }
  }
  for (const r of merged) {
    copy(r.start);
    let n = 1,
      key: string;
    do {
      key = "[" + r.type + "_" + n++ + "]";
    } while (source.includes(key) || tokens.has(key));
    tokens.set(key, source.slice(i, r.end));
    text += key;
    i = r.end;
    offsets.set(text.length, i);
  }
  copy(source.length);
  const restore = (value: string) =>
    value.replace(/\[[A-Z]+_\d+\]/g, (k) => tokens.get(k) ?? k);
  function recover(f: Finding): Finding {
    const row = {
      ...f,
      statement: restore(f.statement),
      condition: restore(f.condition),
      phase: restore(f.phase),
      quantity: restore(f.quantity),
      dates: f.dates.map(restore),
      approval: "pending" as const,
    };
    const evidence = f.evidence.flatMap((e) => {
      const a = offsets.get(e.start),
        b = offsets.get(e.end);
      if (
        e.source_id !== "original" ||
        a === undefined ||
        b === undefined ||
        a >= b ||
        text.slice(e.start, e.end) !== e.quote ||
        source.slice(a, b) !== restore(e.quote)
      )
        return [];
      return [anchor(source, a, b)];
    });
    if (
      f.evidence_state !== "exact" ||
      !evidence.length ||
      evidence.length !== f.evidence.length ||
      row.statement !== evidence[0].quote
    )
      return {
        ...row,
        evidence: [],
        status: "unclear",
        evidence_state:
          f.evidence_state === "ambiguous" ? "ambiguous" : "stale",
      };
    return { ...row, evidence };
  }
  return { text, restore, recover, count: tokens.size, automatic: enabled };
}
export function segmentSpans(
  text: string,
  items: Finding[],
  source = "original",
) {
  const spans = items
    .filter(
      (f) =>
        f.status !== "missing" &&
        f.evidence_state === "exact" &&
        f.approval !== "rejected",
    )
    .flatMap((f) =>
      f.evidence
        .filter((e) => e.source_id === source)
        .map((e) => ({ ...e, id: f.id })),
    );
  const edges = [
    ...new Set([0, text.length, ...spans.flatMap((e) => [e.start, e.end])]),
  ].sort((a, b) => a - b);
  return edges.slice(1).map((end, i) => ({
    start: edges[i],
    text: text.slice(edges[i], end),
    ids: spans
      .filter((e) => e.start <= edges[i] && e.end >= end)
      .map((s) => s.id),
  }));
}
