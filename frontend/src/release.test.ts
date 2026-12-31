import { expect, it } from "vitest";
import { blank } from "./core";
import { limited, gaps, questions } from "./analysis";
import { proposals } from "./scope";
import { mask } from "./privacy";
import { outcome } from "./ReviewTools";
import { dependencyRows } from "./hints";
const review = (s: string) => {
  const items = limited(s);
  return { ...blank(), items: [...items, ...gaps(items)] };
};
it("asks separately about assets without inferring launch", () => {
  const state = review(
    "Build a website with online booking ASAP. I'll send the photos.",
  );
  expect(questions(state)[0].key).toBe("booking_method");
  expect(
    dependencyRows(state).find((d) => d.blocker.decision_key === "photo_date")
      ?.targets.length,
  ).toBeGreaterThan(0);
  expect(
    proposals(state, "I will send photos by 12 May.").map(
      (a) => a.target.decision_key,
    ),
  ).toEqual(["photo_date"]);
  expect(
    questions(review("I'll send the photos by 12 May.")).some(
      (q) => q.key === "photo_date",
    ),
  ).toBe(false);
});
it("keeps a launch question when only the asset date is known", () => {
  expect(
    questions(review("Build a website. I will send photos by 12 May.")).some(
      (q) => q.key === "deadline",
    ),
  ).toBe(true);
});
it("does not promote ambiguous choices", () => {
  expect(outcome("Other", "Other")).toBe("Review custom answers");
  expect(outcome("Undecided", "Undecided")).toBe("Unresolved");
  expect(outcome("Guest", "Guest")).toBe("Match");
  expect(outcome("Guest", "Login")).toBe("Mismatch");
});
it("restores labelled private data and keeps false token strings intact", () => {
  const input =
    "[ID_1] PAN ABCDE1234Z. Budget USD 2300. password: fictional! UPI ID: test@example";
  const plan = mask(input);
  expect(plan.text).not.toMatch(/ABCDE|2300|fictional|test@example/);
  expect(plan.restore(plan.text)).toBe(input);
});
it("distinguishes roles, phase and quantity", () => {
  for (const [t, flag] of [
    ["Build two pages. Build 5 pages.", true],
    ["No payments at launch. Enable payments after launch.", false],
    ["I will send the photos. You will approve the photos.", false],
    ["Budget INR 50k. Budget ₹50,000.", false],
  ] as const)
    expect(
      limited(t).some((f) => f.conflict_group),
      t,
    ).toBe(flag);
});
