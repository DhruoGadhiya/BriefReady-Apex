import { it, expect } from "vitest";
import { mask, segmentSpans } from "./privacy";
import { anchor, finding } from "./core";
it("reverses each occurrence and verifies exact UTF-16 locations", () => {
  const raw =
    "🎨 नमस्ते\r\n[BUDGET_1] ₹50,000 ₹50,000 tester@example.test +91 98765 12345 https://example.org 123456789123";
  const m = mask(raw);
  expect(m.text).toContain(
    "[BUDGET_2] [BUDGET_3] [EMAIL_1] [PHONE_1] [URL_1] [ID_1]",
  );
  expect(m.restore(m.text)).toBe(raw);
  const i = m.text.indexOf("[BUDGET_3]");
  expect(m.recover(finding(anchor(m.text, i, i + 10))).evidence[0].start).toBe(
    raw.lastIndexOf("₹"),
  );
  expect(m.recover(finding(anchor(m.text, i, i + 6))).evidence_state).toBe(
    "stale",
  );
  expect(mask("My maximum budget is ₹50,000.").text).toBe(
    "My maximum budget is [BUDGET_1].",
  );
  expect(mask("Ava", false, [{ start: 0, end: 3 }]).text).toBe("[PRIVATE_1]");
});
it("retains all nested and adjacent marks exactly once", () => {
  const s = "hello world";
  const pieces = segmentSpans(
    s,
    [
      [0, 5],
      [1, 4],
      [5, 10],
    ].map(([a, b]) => finding(anchor(s, a, b))),
  );
  expect(pieces.map((p) => p.text).join("")).toBe(s);
  expect(pieces[1].ids).toHaveLength(2);
});
