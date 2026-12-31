import { describe, expect, it, beforeEach } from "vitest";
import {
  stableCodes,
  reqCode,
  buildProjectExport,
  parseImportedProject,
  saveProject,
  loadProjects,
  renameSavedProject,
  duplicateSavedProject,
  deleteSavedProject,
  clearAllProjects,
} from "./storage";
import {
  EXTENDED_CATEGORIES,
  UNIFIED_STATES,
  ambiguityReason,
  dependencyRows,
  extendedCategory,
  subtypeTag,
  unifiedState,
} from "./hints";
import { limited, gaps, fromEvidence } from "./analysis";
import { anchor, blank, finding } from "./core";

describe("stableCodes and project storage", () => {
  const memory = new Map<string, string>();
  beforeEach(() => {
    memory.clear();
    Object.defineProperty(globalThis, "localStorage", {
      configurable: true,
      value: {
        getItem: (k: string) => memory.get(k) ?? null,
        setItem: (k: string, v: string) => memory.set(k, v),
        removeItem: (k: string) => memory.delete(k),
      },
    });
  });

  it("keeps REQ-001 style identifiers stable across edits and additions", () => {
    const a = finding(anchor("Build a website.", 0, 16), { id: "id-a" });
    const b = finding(anchor("No login.", 0, 9), { id: "id-b" });
    const first = stableCodes([a, b]);
    expect(first).toEqual({ "id-a": "REQ-001", "id-b": "REQ-002" });
    const c = finding(anchor("Add booking.", 0, 12), { id: "id-c" });
    const second = stableCodes([b, c], first);
    expect(second["id-b"]).toBe("REQ-002");
    expect(second["id-c"]).toBe("REQ-003");
    expect(reqCode(second, "id-b")).toBe("REQ-002");
  });

  it("saves, renames, duplicates, deletes, exports, and validates imports", () => {
    const item = finding(anchor("Design a logo.", 0, 14), { id: "x1" });
    const state = { ...blank(), items: [item], codes: stableCodes([item]) };
    const saved = saveProject({
      id: "proj-1",
      name: "Logo work",
      text: "Design a logo.",
      original: "Design a logo.",
      first: "Design a logo.",
      mode: "Manual review",
      initial: [item],
      state,
    });
    expect(saved.ok).toBe(true);
    expect(loadProjects()).toHaveLength(1);
    expect(renameSavedProject("proj-1", "Brand logo").ok).toBe(true);
    expect(loadProjects()[0].name).toBe("Brand logo");
    expect(duplicateSavedProject("proj-1").ok).toBe(true);
    expect(loadProjects()).toHaveLength(2);
    const exported = buildProjectExport({
      id: "proj-1",
      name: "Brand logo",
      text: "Design a logo.",
      original: "Design a logo.",
      first: "Design a logo.",
      mode: "Manual review",
      initial: [item],
      state,
    });
    const imported = parseImportedProject(JSON.stringify(exported));
    expect(imported.ok).toBe(true);
    expect(parseImportedProject("not json").ok).toBe(false);
    expect(parseImportedProject('{"schemaVersion":99}').ok).toBe(false);
    expect(deleteSavedProject("proj-1").ok).toBe(true);
    expect(loadProjects()).toHaveLength(1);
    expect(clearAllProjects().ok).toBe(true);
    expect(loadProjects()).toHaveLength(0);
  });
});

describe("hints, 17 categories, 7 states, Hinglish, currencies, and stress", () => {
  it("explains ambiguous wording without flagging ordinary phrasing", () => {
    expect(ambiguityReason("modern")).toMatch(/reference/i);
    expect(ambiguityReason("ASAP")).toMatch(/deadline/i);
    expect(ambiguityReason("if possible")).toMatch(/launch scope/i);
    expect(ambiguityReason("I would like a website")).toBeNull();
  });

  it("tags secondary requirement subtypes conservatively", () => {
    expect(
      subtypeTag(
        finding(anchor("one-page website", 0, 16), { category: "Deliverables" }),
      ),
    ).toBe("Pages and screens");
    expect(
      subtypeTag(
        finding(anchor("Integrate Razorpay", 0, 18), { category: "Features" }),
      ),
    ).toBe("Integrations");
    expect(
      subtypeTag(
        finding(anchor("Budget ₹30,000", 0, 14), { category: "Commercial" }),
      ),
    ).toBeNull();
  });

  it("separates verified conflict/condition blockers from suggested dependencies", () => {
    const salon = limited(
      "Build a one-page website with online booking. Maybe add reminders later.",
    );
    const suggested = dependencyRows({
      ...blank(),
      items: [...salon, ...gaps(salon)],
    });
    expect(suggested.some((d) => d.kind === "suggested")).toBe(true);
    const clash = dependencyRows({
      ...blank(),
      items: limited("No login required. All visitors must sign in."),
    });
    expect(clash.some((d) => d.kind === "verified")).toBe(true);
  });

  it("covers all 17 extended categories and all 7 unified states", () => {
    expect(EXTENDED_CATEGORIES).toHaveLength(17);
    expect(UNIFIED_STATES).toHaveLength(7);
    expect(
      extendedCategory(
        finding(anchor("Two rounds of feedback included.", 0, 32), {
          category: "Deliverables",
        }),
      ),
    ).toBe("Revision policy");
    expect(
      extendedCategory(
        finding(anchor("6 months maintenance and SLA support.", 0, 37), {
          category: "Deliverables",
        }),
      ),
    ).toBe("Maintenance expectations");
    expect(
      extendedCategory(
        finding(anchor("No online payments.", 0, 19), {
          polarity: "exclude",
          category: "Features",
        }),
      ),
    ).toBe("Explicit exclusions");
    expect(unifiedState(finding(undefined, { status: "missing" }))).toBe(
      "missing",
    );
    expect(
      unifiedState(
        finding(anchor("No login.", 0, 9), { conflict_group: "login" }),
      ),
    ).toBe("conflict");
    expect(
      unifiedState(
        finding(anchor("Add analytics.", 0, 14), {
          provenance: "builder",
          status: "confirmed",
        }),
      ),
    ).toBe("assumption");
    expect(
      unifiedState(
        finding(anchor("No ads.", 0, 7), {
          polarity: "exclude",
          status: "confirmed",
        }),
      ),
    ).toBe("excluded");
    expect(
      unifiedState(
        finding(anchor("Custom edit.", 0, 12), {
          edited_by_user: true,
          status: "confirmed",
        }),
      ),
    ).toBe("needs_review");
  });

  it("handles Hinglish mixed text, multiple currencies, ISO dates, and long briefs", () => {
    const hinglish =
      "Mujhe modern website chahiye jaldi. Online payments abhi nahi chahiye. Shayad reminders baad mein add karenge.";
    const hRows = limited(hinglish);
    expect(hRows.some((r) => r.polarity === "exclude")).toBe(true);
    expect(hRows.some((r) => r.status === "unclear")).toBe(true);

    for (const [txt, qty] of [
      ["Budget is EUR 2,500.", "2,500"],
      ["Budget is GBP 1,200.", "1,200"],
      ["Budget is Rs. 45,000.", "45,000"],
      ["Budget is $750.", "750"],
    ]) {
      expect(fromEvidence(anchor(txt, 0, txt.length, "r")).quantity).toBe(qty);
    }

    const iso = "Delivery by 2027-03-15.";
    expect(fromEvidence(anchor(iso, 0, iso.length, "d")).dates).toEqual([
      "2027-03-15",
    ]);

    const longBrief = Array.from(
      { length: 200 },
      (_, i) => `Build feature module ${i} for the client portal.`,
    ).join(" ");
    expect(longBrief.length).toBeGreaterThan(8000);
    const start = performance.now();
    const res = limited(longBrief);
    expect(res.length).toBeGreaterThan(100);
    expect(performance.now() - start).toBeLessThan(1000);
  });
});
