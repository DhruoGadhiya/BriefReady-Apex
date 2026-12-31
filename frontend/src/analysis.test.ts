import { it, expect } from "vitest";
import {
  limited,
  gaps,
  questions,
  approveReply,
  replyChanges,
} from "./analysis";
import { anchor, blank, verified } from "./core";
const salon =
  "Build a modern one-page website for my salon with online booking ASAP. I'll send the photos. No online payments at launch. Maybe add reminders later.";
it("separates explicit commitments, vague terms, exclusions and dependent gaps", () => {
  const rows = limited(salon),
    state = { ...blank(), items: [...rows, ...gaps(rows)] };
  expect(rows.filter(verified).map((f) => f.statement)).toEqual([
    "one-page website for my salon",
    "online booking",
    "I'll send the photos",
    "No online payments at launch.",
  ]);
  expect(rows.find((f) => f.actor === "client")?.statement).toContain("photos");
  expect(rows.find((f) => f.polarity === "exclude")?.phase).toBe("at launch");
  const q = questions(state);
  expect(q[0].key).toBe("booking_method");
  expect(q.map((x) => x.key)).toEqual(
    expect.arrayContaining([
      "design",
      "deadline",
      "text_owner",
      "acceptance",
      "reminders",
    ]),
  );
  const text = "Staff should approve requests. We'll write the text.";
  let next = approveReply(
    state,
    q[0].rows[0],
    anchor(text, 0, 30, "reply1"),
    text,
  );
  next = approveReply(
    next,
    q.find((x) => x.key === "text_owner")!.rows[0],
    anchor(text, 31, text.length, "reply2"),
    text,
  );
  expect(questions(next)).toHaveLength(q.length - 2);
  const conflict = "Please integrate Razorpay before launch.";
  expect(
    replyChanges(
      next.items,
      rows[5],
      anchor(conflict, 0, conflict.length, "reply3"),
    ).clashes,
  ).toHaveLength(1);
});
it("conflicts and conditions stay open", () => {
  const items = limited("No login required. All visitors must sign in.");
  expect(items.every((f) => f.status === "unclear")).toBe(true);
  const qs = questions({ ...blank(), items });
  expect(qs).toHaveLength(1);
  expect(qs[0].priority).toBe(0);
  expect(
    limited(
      "No online payments unless the premium package is approved before launch.",
    )[0].condition,
  ).toContain("unless");
  expect(limited("Send a draft by 12 May. Launch by 20 May.")).toHaveLength(2);
  expect(
    limited("We supply images. You write the text.").map((f) => f.actor),
  ).toEqual(["client", "builder"]);
});
it("does not pad unrelated or complete requests", () => {
  for (const input of [
    "",
    "Good morning, how are you?",
    "Design a logo by 15 May. Done when the SVG passes tests.",
  ])
    expect(gaps(limited(input))).toHaveLength(0);
});
it.each([
  "Build an e-commerce website",
  "Create a hospital appointment system",
  "Design a mobile app",
  "Prepare a student project",
  "I need a portfolio website",
  "Build restaurant ordering",
  "Develop a dashboard",
  "Create UI/UX designs",
  "Paint a mural",
])("handles %s", (s) => expect(limited(s).some(verified)).toBe(true));
