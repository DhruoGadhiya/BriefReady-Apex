import { describe, expect, it } from "vitest";
import {
  buildClientPayload,
  decodeReviewHash,
  encodeReviewHash,
  formatClientReply,
} from "./clientLink";
import { limited, gaps } from "./analysis";
import { blank, verified } from "./core";

describe("shareable client review link", () => {
  it("round-trips unicode scope and excludes internal/private builder fields", () => {
    const items = limited(
      "Build a modern one-page website for my salon with online booking ASAP. I'll send the photos. No online payments at launch. Maybe add reminders later.",
    );
    const withGaps = [...items, ...gaps(items)].map((f) =>
      verified(f) ? { ...f, approval: "approved" as const } : f,
    );
    const state = { ...blank(), items: withGaps };
    const payload = buildClientPayload("Salon 🎨 ₹30,000", state);

    expect(payload.agreed.some((s) => s.includes("online booking"))).toBe(true);
    expect(payload.exclusions).toContain("No online payments at launch.");
    expect(payload.questions.length).toBeGreaterThan(0);
    // Ensure internal IDs/evidence offsets are never serialized in client links
    expect(Object.keys(payload).sort()).toEqual([
      "agreed",
      "exclusions",
      "questions",
      "title",
      "v",
    ]);

    const encoded = encodeReviewHash(payload);
    expect(encoded.ok).toBe(true);
    if (!encoded.ok) return;
    expect(encoded.hash.startsWith("#review=")).toBe(true);
    const decoded = decodeReviewHash(encoded.hash);
    expect(decoded).toEqual(payload);
  });

  it("rejects malformed or oversized hashes safely", () => {
    expect(decodeReviewHash("")).toBeNull();
    expect(decodeReviewHash("#other=abc")).toBeNull();
    expect(decodeReviewHash("#review=!!!not-base64!!!")).toBeNull();
    expect(decodeReviewHash("#review=" + "a".repeat(9000))).toBeNull();
    const huge = encodeReviewHash({
      v: 1,
      title: "Huge",
      agreed: Array.from({ length: 40 }, () => "x".repeat(350)),
      exclusions: [],
      questions: [],
    });
    expect(huge.ok).toBe(false);
  });

  it("formats client replies cleanly for BriefReady Clarifications import", () => {
    const payload = {
      v: 1 as const,
      title: "Salon",
      agreed: [],
      exclusions: [],
      questions: [
        { key: "booking_method", label: "Approval?", priority: 0, why: "Scope" },
        { key: "budget", label: "Budget?", priority: 1, why: "Cost" },
      ],
    };
    expect(
      formatClientReply(payload, {
        booking_method: "Salon staff will approve bookings manually",
        budget: "The budget is ₹30,000.",
      }),
    ).toBe(
      "Salon staff will approve bookings manually. The budget is ₹30,000.",
    );
  });
});
