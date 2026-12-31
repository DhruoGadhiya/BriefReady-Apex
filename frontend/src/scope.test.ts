import { it, expect } from "vitest";
import { limited, gaps, checkCoverage, fromEvidence } from "./analysis";
import { anchor, blank } from "./core";
import { readiness, proposals, resolve, projectBrief } from "./scope";
it("keeps the project budget open when Gemini labels a payment exclusion Commercial", () => {
  const rows = limited(
    "Build a website with online booking. No online payments at launch.",
  );
  for (const row of rows)
    if (row.polarity === "exclude") row.category = "Commercial";
  expect(gaps(rows).some((row) => row.decision_key === "budget")).toBe(true);
});
it("resolves the three independent salon decisions with exact reply evidence", () => {
  const input =
    "Build a modern one-page website for my salon with online booking ASAP. I'll send the photos. No online payments at launch. Maybe add reminders later.";
  const reply =
    "Salon staff will approve bookings manually. The budget is ₹30,000. Launch is required by 15 March 2027.";
  const items = limited(input);
  const state = { ...blank(), items: [...items, ...gaps(items)] };
  const changes = proposals(state, reply);
  expect(changes.map((x) => x.target.decision_key).sort()).toEqual([
    "booking_method",
    "budget",
    "deadline",
  ]);
  const next = resolve(state, reply, changes);
  expect(readiness(next).score).toBeGreaterThan(readiness(state).score);
  const brief = projectBrief("Salon", next);
  for (const s of ["₹30,000", "15 March 2027", "approve bookings manually"])
    expect(brief).toContain(s);
  expect(next.items.find((f) => f.polarity === "exclude")).toEqual(
    items.find((f) => f.polarity === "exclude"),
  );
  for (const { e } of changes)
    expect(reply.slice(e.start, e.end)).toBe(e.quote);
});
it("extracts formatted budgets and dates from local reply evidence", () => {
  const budget = "The budget is ₹30,000.";
  expect(fromEvidence(anchor(budget, 0, budget.length, "r1")).quantity).toBe(
    "30,000",
  );
  const short = "My budget is 50k.";
  expect(fromEvidence(anchor(short, 0, short.length, "r2")).quantity).toBe(
    "50000",
  );
  const deadline = "Launch is required by 15 March 2027.";
  expect(fromEvidence(anchor(deadline, 0, deadline.length, "r3")).dates).toEqual(
    ["15 March 2027"],
  );
});
it("cleanly checks the live seven-record Gemini salon response without duplicates", () => {
  const text =
    "Build a modern one-page website for my salon with online booking ASAP. I'll send the photos. No online payments at launch. Maybe add reminders later.";
  const quote = (q: string) => {
    const start = text.indexOf(q);
    return fromEvidence(anchor(text, start, start + q.length));
  };
  const live = [
    quote("modern"),
    quote("one-page website"),
    quote("online booking"),
    quote("ASAP"),
    quote("I'll send the photos."),
    quote("No online payments at launch."),
    quote("Maybe add reminders later."),
  ];
  const checked = checkCoverage(text, live);
  expect(checked).toHaveLength(7);
  expect(
    checked.find((r) => r.category === "Deliverables")?.statement,
  ).toBe("one-page website for my salon");
  expect(checked.find((r) => r.polarity === "exclude")?.phase).toBe(
    "at launch",
  );
});
it("shows critical conflict even if other requirements are complete", () =>
  expect(
    readiness({
      ...blank(),
      items: limited("No login required. All visitors must sign in."),
    }).blockers.length,
  ).toBeGreaterThan(0));
