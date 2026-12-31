import type { Finding } from "./schema";
const aliases: Record<string, RegExp> = {
  photo_date:
    /\b(photos?|photographs?|images?|pictures?|gallery|launch|website)\b/i,
  booking_method: /booking|appointment|reservation/i,
  availability: /booking|appointment|reservation/i,
  provider: /payment|checkout/i,
  text_owner: /website|page|launch/i,
  deadline: /launch|deliverable|handoff/i,
  login: /authentication|sign.in|log.in|guest access/i,
  budget: /payment|cost|estimate|pricing/i,
};
export function links(rows: Finding[], f: Finding) {
  return rows.filter(
    (r) =>
      r.id !== f.id &&
      r.approval !== "rejected" &&
      (r.decision_key === f.decision_key ||
        (f.conflict_group && r.conflict_group === f.conflict_group) ||
        (Object.hasOwn(aliases, f.decision_key) &&
          aliases[f.decision_key].test(r.statement))),
  );
}
export const images = /\b(photos?|photographs?|pictures?|images?)\b/i;
export const dated =
  /\b(?:\d{1,2}[ /-](?:[a-z]{3,9}|\d{1,2})|\d{4}-\d\d-\d\d|(?:jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)\w* \d+|today|tomorrow|(?:mon|tues|wednes|thurs|fri|satur|sun)day)\b/i;
const names =
  "zero one two three four five six seven eight nine ten eleven twelve".split(
    " ",
  );
export function counts(s: string) {
  return [
    ...s
      .toLowerCase()
      .matchAll(
        /\b(\d+|one|two|three|four|five|six|seven|eight|nine|ten|eleven|twelve)[ -]+(page|screen|revision|photo|image|product|user|slot|round|seat|report|video|language)s?\b/g,
      ),
  ].map((m) => ({
    unit: m[2].replace("image", "photo"),
    value: String(names.includes(m[1]) ? names.indexOf(m[1]) : Number(m[1])),
  }));
}
const money = (s: string) => {
  const m = s
    .replaceAll(",", "")
    .toLowerCase()
    .match(
      /(₹|rs\.?|inr|usd|eur|gbp|\$|€|£)\s*(\d+(?:\.\d+)?)\s*(k|lakh|crore|million)?\b/,
    );
  if (!m) return s.match(/\b\d+(?:\.\d+)?\b/)?.[0];
  const units: Record<string, string> = {
    "₹": "inr",
    rs: "inr",
    $: "usd",
    "€": "eur",
    "£": "gbp",
  };
  const scales: Record<string, number> = {
    k: 1000,
    lakh: 100000,
    crore: 10000000,
    million: 1000000,
  };
  return (
    (units[m[1].replace(".", "")] ?? m[1]) + Number(m[2]) * (scales[m[3]] ?? 1)
  );
};
export function dispute(a: Finding, b: Finding) {
  const x = a.statement.toLowerCase(),
    y = b.statement.toLowerCase();
  if (
    a.status === "missing" ||
    b.status === "missing" ||
    a.condition ||
    b.condition
  )
    return "";
  const phase = (s: string) =>
    s
      .match(
        /\b(?:phase \d+|v\d+|after launch|(?:before|at|for) launch)\b/,
      )?.[0]
      .replace(/^(before|at|for) launch$/, "launch");
  if (phase(x) && phase(y) && phase(x) !== phase(y)) return "";
  const role = (s: string) =>
    s.match(
      /\b(admin|staff|customer|visitor|guest|student|vendor|member)s?\b/,
    )?.[1];
  const act = (s: string) =>
    s
      .match(
        /\b(send|provide|supply|share|write|create|approve|edit|modify|view|read)\b/,
      )?.[1]
      .replace(/send|provide|supply|share/, "supply")
      .replace(/write|create/, "create");
  if (role(x) && role(y) && role(x) !== role(y)) return "";
  if (act(x) && act(y) && act(x) !== act(y)) return "";
  const cx = counts(x),
    cy = counts(y);
  if (
    cx.length === 1 &&
    cy.length === 1 &&
    cx[0].unit === cy[0].unit &&
    cx[0].value !== cy[0].value &&
    !/\b(minimum|maximum|up to|at least|extra|additional|more)\b/.test(
      x + " " + y,
    )
  )
    return "quantity-" + cx[0].unit;
  if (a.decision_key !== b.decision_key) return "";
  if (a.decision_key === "budget" && money(x) && money(y))
    return money(x) === money(y) ? "" : "budget";
  if (
    a.decision_key === "booking" &&
    [x, y].some((s) => /instant|auto.confirm/.test(s)) &&
    [x, y].some((s) => /manual|staff approv/.test(s))
  )
    return "booking";
  return a.polarity !== b.polarity ||
    (a.actor !== b.actor &&
      a.actor !== "unknown" &&
      b.actor !== "unknown" &&
      act(x) &&
      act(y))
    ? a.decision_key
    : "";
}
