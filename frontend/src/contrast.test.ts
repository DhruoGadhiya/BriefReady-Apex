import { it, expect } from "vitest";
function luminance(hex: string) {
  return hex
    .match(/../g)!
    .map((v, i) => {
      const n = parseInt(v, 16) / 255;
      return (
        (n <= 0.04045 ? n / 12.92 : ((n + 0.055) / 1.055) ** 2.4) *
        [0.2126, 0.7152, 0.0722][i]
      );
    })
    .reduce((a, b) => a + b);
}
it("checks foreground, highlights, controls and focus contrast", () => {
  for (const [a, b, min] of [
    ["0f172a", "ffffff", 4.5],
    ["065f46", "ecfdf5", 4.5],
    ["92400e", "fffbeb", 4.5],
    ["9f1239", "fff1f2", 4.5],
    ["5b21b6", "f5f3ff", 4.5],
    ["4338ca", "eef2ff", 4.5],
    ["0f172a", "d1fae5", 4.5],
    ["0f172a", "fde68a", 4.5],
    ["0f172a", "ffe4e6", 4.5],
    ["0f172a", "fef9c3", 4.5],
    ["0f172a", "e2e8f0", 4.5],
    ["475569", "f8fafc", 4.5],
    ["ffffff", "2563eb", 4.5],
    ["64748b", "ffffff", 3],
    ["2563eb", "eff6ff", 3],
    ["f59e0b", "0f172a", 3],
  ] as const) {
    const l = [luminance(a), luminance(b)].sort((a, b) => a - b);
    expect((l[1] + 0.05) / (l[0] + 0.05)).toBeGreaterThanOrEqual(min);
  }
});
