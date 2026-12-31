import example from "../../contracts/audit.json";
import { it, expect } from "vitest";
import { response } from "./schema";
it("uses browser offsets", () => {
  const e = response.parse(example.response).records[0].evidence[0];
  expect(example.request.text.slice(e.start, e.end)).toBe(e.quote);
});
