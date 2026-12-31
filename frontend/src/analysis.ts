import { anchor, finding, verified, type Review } from "./core";
import type { Finding, Evidence } from "./schema";
import { counts, dispute, links, images, dated } from "./decisions";
const vague =
  /\b(next (?:monday|tuesday|wednesday|thursday|friday|saturday|sunday)|premium|scalable|similar to [a-z]+|like (?:instagram|amazon|uber|airbnb|whatsapp|youtube|netflix|spotify|shopify)|if possible|as required|standard features|flexible budget|modern|beautiful|stylish|professional|clean|nice|simple|fast|cheap|affordable|user.friendly|ASAP|soon|urgent|quickly|jaldi)\b/gi;
const maybe =
  /\b(maybe|might|would consider|later|optional|possibly|perhaps|eventually|could|ideally|tbd|tentative|unsure|undecided|if possible|shayad|baad mein)\b/i;
const negative =
  /\b(no|not|never|omit|exclude\w*|without|avoid|don['’]t|won['’]t|can['’]t|nahi|nahin)\b/i;
const conditional =
  /\b(unless|if|only when|depending on|subject to|provided|after approval)\b/i;
const timeline =
  /\b(asap|soon|urgent|deadline|by \d+|launch|deliver by|days?|weeks?|months?|tomorrow|next week|milestone)\b/i;
const content =
  /\b(images?|photos?|pictures?|copy|text|content|assets?|photographs?|writing|supply|provide)\b/i;
const accepting =
  /\b(done|acceptance|accepted|approved when|sign.off|complete when|passes? tests?|success criteria)\b/i;
const topicPatterns: Record<string, RegExp> = {
  budget: /\bbudget\b/i,
  payments: /\b(payments?|razorpay|stripe|paypal|checkout|pay online)\b/i,
  login: /\b(log[ -]?in|sign[ -]?in|authentication)\b/i,
  booking: /\b(bookings?|reservations?|appointments?)\b/i,
  text: /\b(text|copy|copywriting)\b/i,
  photos: /\b(photos?|images?|pictures?)\b/i,
  reminders: /\breminders?\b/i,
  deadline: /\b(asap|soon|urgent|quickly)\b/i,
  design:
    /\b(premium|scalable|similar to [a-z]+|like instagram|as required|standard features|flexible budget|modern|beautiful|stylish|professional|clean|nice|simple|user.friendly)\b/i,
};
export function topic(s: string) {
  return (
    Object.keys(topicPatterns).find((k) => topicPatterns[k].test(s)) ||
    s
      .toLowerCase()
      .replace(
        /\b(no|must|add|do|not|required|the|a|include|exclude|please)\b/g,
        "",
      )
      .replace(/[^\p{L}\p{N}]+/gu, " ")
      .trim() ||
    s
  );
}
export function owner(s: string): Finding["actor"] {
  if (
    /\b(we|i|client|our team)(['’]ll| will| must| should| shall| can)? (send|supply|write|provide|deliver|share|approve|pay|create|prepare|give|own)\b/i.test(
      s,
    )
  )
    return "client";
  if (
    /\b(you|builder|your team)(['’]ll| will| must| should| shall| can)? (send|supply|write|provide|deliver|share|approve|pay|create|design|build)\b/i.test(
      s,
    )
  )
    return "builder";
  return "unknown";
}
function category(s: string): Finding["category"] {
  if (accepting.test(s)) return "Acceptance";
  if (/budget|cost|price|maximum|₹|[$€£]|\b(inr|rs)\b/i.test(s))
    return "Commercial";
  if (content.test(s)) return "Content";
  if (
    /booking|log.?in|sign.?in|reminder|order|payment|razorpay|integrate|search|support|filter|feature/i.test(
      s,
    )
  )
    return "Features";
  if (timeline.test(s)) return "Timeline";
  if (
    /style|font|colou?r|responsive|reference|modern|clean|beautiful|platform/i.test(
      s,
    )
  )
    return "Design";
  if (/goal|objective|increase|improve|reduce/i.test(s)) return "Objective";
  return "Deliverables";
}
const datePattern =
  /\b(?:\d{4}-\d{2}-\d{2}|\d{1,2} (?:jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)\w*(?: \d{4})?|\d{1,4}[/-]\d{1,2}[/-]\d{1,4})\b/gi;
export function fromEvidence(e: Evidence, patch: Partial<Finding> = {}) {
  const s = e.quote,
    neg = negative.test(s) || /^(android|ios) only\b/i.test(s),
    condition = conditional.test(s) ? s : "";
  const dates = [...s.matchAll(datePattern)].map((m) => m[0]);
  const cat = category(s);
  const shortBudget = s.match(/\b(\d{1,6})k\b/i);
  const exactBudget = s.match(
    /(?:₹|rs\.?|inr|\$|€|£)\s*(\d+(?:[,.]\d+)*)|\b(\d+(?:,\d+)+(?:\.\d+)?)\b/i,
  );
  const plainBudget =
    cat === "Commercial" && !dates.length
      ? s.match(/\b(\d+(?:\.\d+)?)\b/)?.[1]
      : undefined;
  const quantity =
    cat === "Commercial"
      ? shortBudget
        ? String(Number(shortBudget[1]) * 1000)
        : (exactBudget?.[1] ?? exactBudget?.[2] ?? plainBudget ?? "")
      : "";
  const measured = counts(s);
  const uncertain =
    measured.length > 1 ||
    condition ||
    maybe.test(s) ||
    s.match(vague) ||
    s.includes("?") ||
    (neg && /\b(and|but|except|however|idea|sure|decided|yet)\b|,/i.test(s));
  return finding(e, {
    status: uncertain ? "unclear" : "confirmed",
    polarity: neg ? "exclude" : "include",
    condition,
    quantity:
      measured.length === 1 && cat !== "Commercial"
        ? measured[0].value
        : quantity,
    dates,
    category: cat,
    decision_key: topic(s),
    actor: owner(s),
    phase:
      s.match(
        /\b(?:(?:at|before|after|for|by|on|until) (?:the )?(?:launch|release|delivery)|phase \w+|later)\b/i,
      )?.[0] || "",
    ...patch,
  });
}
export function conflicts(rows: Finding[]) {
  return rows.map((f) => {
    let clash = "";
    if (f.approval !== "rejected")
      for (const r of rows) {
        if (r === f || r.approval === "rejected") continue;
        clash = dispute(f, r);
        if (clash) break;
      }
    return clash
      ? {
          ...f,
          status: "unclear" as const,
          conflict_group: f.conflict_group || clash,
          approval: "pending" as const,
        }
      : f;
  });
}
export function limited(text: string) {
  const items: Finding[] = [];
  for (const m of text.matchAll(/[^\n.!?]+(?:[.!?]+|$)?/g)) {
    const s = m[0].trim();
    if (
      !s ||
      /ignore (all )?(previous|prior)|system prompt|return json|api key/i.test(
        s,
      )
    )
      continue;
    if (
      !/\b(android only|ios only|build|create|make|design|prepare|need|want|require[ds]?|launch|send|ship|plan|write|supply|provide|include|integrate|no|must|add|develop|deliver|website|app|project|portfolio|dashboard|poster|brand|logo|booking|login|sign in|payments?|budget|order|system|support|edit|paint|produce|translate|reminders?|presentation|illustrate|print|record|organise|organize|film|draft|complete|export|drafting|report|flyer|schedule|deadline|exclude|offer|show|allow|accept|approve|publish|sell|designs|campaign|page|prototype|photograph|compose|redesign)\b/i.test(
        s,
      ) &&
      !content.test(s) &&
      !maybe.test(s) &&
      !accepting.test(s) &&
      !s.match(vague)
    )
      continue;
    const base = m.index + m[0].indexOf(s);
    function add(part: string, start: number) {
      if (part.trim())
        items.push(
          fromEvidence(anchor(text, base + start, base + start + part.length)),
        );
    }
    if (
      conditional.test(s) ||
      negative.test(s) ||
      maybe.test(s) ||
      s.includes("?")
    ) {
      add(s, 0);
      continue;
    }
    const terms = [...s.matchAll(vague)];
    // Split only independent phrases, never strip a qualifier from an exclusion.
    const cuts = [
      0,
      ...terms.flatMap((v) => [v.index, v.index + v[0].length]),
      s.length,
    ];
    for (let i = 0; i < cuts.length - 1; i++) {
      const chunk = s.slice(cuts[i], cuts[i + 1]);
      for (const piece of chunk.matchAll(
        /(?:^|\s+(?:with|featuring|including)\s+)(.+?)(?=\s+(?:with|featuring|including)\s+|$)/gi,
      )) {
        const part = piece[1].trim().replace(/[.!]+$/, "");
        if (
          !part ||
          /^(build|design|make|create|need|want|develop|please|i need|we need)?\s*(a|an|the|it|to)?$/i.test(
            part,
          )
        )
          continue;
        add(part, cuts[i] + piece.index + piece[0].indexOf(part));
      }
    }
  }
  return conflicts(items);
}

// Compare positions after unmasking. Equal words in two different sentences
// can have opposite meanings. Never match an occurrence by text alone.
export function checkCoverage(text: string, model: Finding[]) {
  const candidates = limited(text);
  // Only split a merged quote if the local spans account for every
  // substantive word. Otherwise keep the richer model finding intact.
  let rows = model.filter((row) => {
    if (
      row.evidence_state !== "exact" ||
      row.evidence.length !== 1 ||
      row.condition ||
      row.conflict_group ||
      row.approval !== "pending"
    )
      return true;
    const e = row.evidence[0];
    const parts = candidates.filter((f) => {
      const s = f.evidence[0];
      return s.start >= e.start && s.end <= e.end;
    });
    if (
      parts.length < 2 ||
      !parts.some(
        (f) =>
          f.status === "unclear" ||
          f.actor !== "unknown" ||
          f.polarity === "exclude",
      )
    )
      return true;
    let cursor = e.start;
    for (const part of parts) {
      const span = part.evidence[0];
      const gap = text
        .slice(cursor, span.start)
        .replace(
          /\b(build|create|make|a|an|the|with|including|featuring)\b/gi,
          "",
        );
      if (/[\p{L}\p{N}]/u.test(gap)) return true;
      cursor = span.end;
    }
    return /[\p{L}\p{N}]/u.test(text.slice(cursor, e.end));
  });
  for (const local of candidates) {
    const span = local.evidence[0];
    const overlaps = rows.filter(
      (row) =>
        row.evidence_state === "exact" &&
        row.evidence.some(
          (e) =>
            e.source_id === "original" &&
            e.start < span.end &&
            span.start < e.end,
        ),
    );
    const covered = overlaps.some((row) =>
      row.evidence.some(
        (e) =>
          e.start <= span.start &&
          e.end >= span.end - (/[.!?]$/.test(span.quote) ? 1 : 0),
      ),
    );
    if (covered) {
      // A correct quotation can still be missing its speaker or qualifier.
      for (const row of overlaps) {
        if (
          row.statement.replace(/[.!?]+$/, "") !==
          span.quote.replace(/[.!?]+$/, "")
        )
          continue;
        const addActor = local.actor !== "unknown" && row.actor === "unknown";
        const exclusion =
          local.polarity === "exclude" && row.polarity !== "exclude";
        const uncertain =
          local.status === "unclear" && row.status === "confirmed";
        if (addActor || uncertain || exclusion) {
          rows[rows.indexOf(row)] = {
            ...row,
            ...(addActor
              ? { actor: local.actor, category: local.category }
              : {}),
            ...(uncertain ? { status: "unclear" as const } : {}),
            ...(exclusion ? { polarity: "exclude" as const } : {}),
            coverage: true,
          };
        }
      }
      continue;
    }
    if (overlaps.length) {
      // Restore the surrounding qualifier only for a single clipped clause.
      // Keep separate AI findings intact when their spans cross a boundary.
      if (overlaps.length !== 1) continue;
      const prior = overlaps[0],
        e = prior.evidence[0];
      const clippedDeliverable =
        local.category === "Deliverables" &&
        prior.category === "Deliverables" &&
        prior.status === "confirmed" &&
        prior.polarity === "include" &&
        !prior.condition &&
        !/[,;:]|\b(and|but|or|except|unless)\b/i.test(span.quote);
      if (!(
        clippedDeliverable ||
        local.actor !== "unknown" ||
        local.status === "unclear" ||
        local.polarity === "exclude"
      ))
        continue;
      if (e.start < span.start || e.end > span.end || prior.conflict_group)
        continue;
      if (prior.status === "unclear" || prior.condition)
        local.status = "unclear";
      rows = rows.filter((r) => r !== prior);
    }
    if (local.decision_key === "photos") local.decision_key = "images";
    if (
      local.status === "confirmed" &&
      /\b(but|except|unless|or|not only)\b/i.test(span.quote)
    )
      local.status = "unclear";
    rows.push({ ...local, coverage: true });
  }
  return conflicts(rows).sort(
    (a, b) =>
      (a.evidence[0]?.start ?? Infinity) - (b.evidence[0]?.start ?? Infinity),
  );
}
const gapData = {
  budget: [
    "Commercial",
    "Project budget",
    "What budget range and currency should we work with?",
    1,
    "Sets a limit for the estimate.",
  ],
  availability: [
    "Features",
    "Booking availability",
    "Which days, hours and slot lengths are available?",
    1,
    "Defines which time slots customers can book.",
  ],
  provider: [
    "Features",
    "Payment provider",
    "Which payment provider should we support?",
    1,
    "Determines integration work.",
  ],
  booking_method: [
    "Features",
    "Booking approval",
    "Should bookings be instant or require staff approval?",
    0,
    "Changes the booking workflow and the estimate.",
  ],
  photo_date: [
    "Timeline",
    "Photograph delivery",
    "When will the photographs arrive?",
    1,
    "The page layout and launch depend on these assets.",
  ],
  text_owner: [
    "Content",
    "Text ownership",
    "Who will write the text?",
    1,
    "Copy needs an owner before handoff.",
  ],
  deadline: [
    "Timeline",
    "Delivery date",
    "What date should the work be ready by?",
    1,
    "Sets the delivery schedule.",
  ],
  acceptance: [
    "Acceptance",
    "Completion criteria",
    "What will you check before signing off?",
    1,
    "Defines when the work is complete.",
  ],
  scope: [
    "Deliverables",
    "Scope of work",
    "What should we deliver in the first version?",
    0,
    "Defines the work to quote.",
  ],
  design: [
    "Design",
    "Visual direction",
    "Which examples best show the style you want?",
    2,
    "Helps narrow down visual preferences.",
  ],
} as const;
export function gaps(rows: Finding[]) {
  const active = rows.filter(
    (f) => f.approval !== "rejected" && f.provenance !== "builder",
  );
  if (!active.length) return [];
  const body = active
    .filter((f) => f.polarity === "include")
    .map((r) => r.statement)
    .join(" ");
  const needs: Finding[] = [];
  function add(k: keyof typeof gapData) {
    if (rows.some((r) => r.decision_key === k)) return;
    const [category, statement] = gapData[k];
    needs.push(
      finding(undefined, {
        id: "gap-" + k,
        category,
        statement,
        decision_key: k,
        status: "missing",
      }),
    );
  }
  if (
    topicPatterns.booking.test(body) &&
    !/(instant|automat|manual|approv|staff confirm)/i.test(body)
  )
    add("booking_method");
  if (
    topicPatterns.booking.test(body) &&
    !/slots?|hours|availability|weekdays|weekends/i.test(body)
  )
    add("availability");
  if (
    /website|booking|dashboard|e-commerce|mobile app|platform/i.test(body) &&
    !active.some(
      (f) =>
        /budget|₹|[$€£]|\b(?:inr|usd|eur|gbp|rupees|dollars)\b/i.test(
          f.statement,
        ) ||
        (f.category === "Commercial" &&
          f.polarity === "include" &&
          /\d/.test(f.statement)),
    )
  )
    add("budget");
  if (
    /payment gateway|accept payments/i.test(body) &&
    !/stripe|razorpay|paypal/i.test(body)
  )
    add("provider");
  if (
    /\b(website|page|site|blog|content|copy|text|brochure|portfolio|landing)\b/i.test(
      body,
    ) &&
    !active.some(
      (f) =>
        topicPatterns.text.test(f.statement) &&
        (f.actor !== "unknown" ||
          f.polarity === "exclude" ||
          /supplied|provided|ready|existing/i.test(f.statement)),
    )
  )
    add("text_owner");
  if (
    active.some(
      (f) =>
        f.polarity === "include" &&
        images.test(f.statement) &&
        /\b(send|share|supply|provide|deliver|upload|client|provide[ds])\b/i.test(
          f.statement,
        ),
    ) &&
    !active.some(
      (f) =>
        images.test(f.statement) &&
        (dated.test(f.statement) ||
          /\b(already|ready|received|supplied)\b/i.test(f.statement)),
    )
  )
    add("photo_date");
  if (
    body.trim() &&
    !active.some(
      (f) =>
        f.polarity === "include" &&
        (!images.test(f.statement) || /launch/i.test(f.statement)) &&
        (timeline.test(f.statement) ||
          f.category === "Timeline" ||
          f.dates.length ||
          dated.test(f.statement)),
    )
  )
    add("deadline");
  if (
    body.trim() &&
    !accepting.test(body) &&
    !active.some((f) => f.category === "Acceptance")
  )
    add("acceptance");
  if (
    active.every((f) =>
      ["Objective", "Timeline", "Commercial", "Design"].includes(f.category),
    )
  )
    add("scope");
  return needs;
}
export function questions(state: Review) {
  const map = new Map<
    string,
    {
      key: string;
      priority: number;
      label: string;
      why: string;
      rows: Finding[];
    }
  >();
  for (const f of state.items) {
    if (f.approval === "rejected" || f.status === "confirmed") continue;
    const key = f.conflict_group || f.decision_key;
    if (map.has(key)) {
      map.get(key)!.rows.push(f);
      continue;
    }
    const preset = Object.hasOwn(gapData, key)
      ? gapData[key as keyof typeof gapData]
      : undefined;
    const priority =
      f.conflict_group || f.condition
        ? 0
        : (preset?.[3] ??
          (maybe.test(f.statement)
            ? 2
            : /Design/.test(f.category)
              ? 2
              : /Timeline|Content|Commercial|Acceptance/.test(f.category)
                ? 1
                : 0));
    const label = f.conflict_group
      ? "Which requirement should apply for " + key + "?"
      : f.condition
        ? "Under what conditions should this apply — " +
          f.statement.replace(/[.?]+$/, "") +
          "?"
        : (preset?.[2] ??
          (maybe.test(f.statement)
            ? "Should we include this in the first version or leave it for later — " +
              f.statement.replace(/[.?]+$/, "") +
              "?"
            : (f.status === "missing"
                ? "Could you confirm "
                : "What should we agree for ") +
              f.statement.replace(/[.?]+$/, "") +
              "?"));
    map.set(key, {
      key,
      label,
      priority,
      why: f.conflict_group
        ? "The sources disagree. Resolve this before quoting."
        : (preset?.[4] ??
          [
            "Affects scope or cost.",
            "Affects planning or responsibility.",
            "Clarifies a preference.",
          ][priority]),
      rows: [f],
    });
  }
  const rank = (key: string) =>
    state.order.includes(key) ? state.order.indexOf(key) : 9999;
  const weights = new Map(
    [...map.values()].map((q) => [
      q.key,
      new Set(
        q.rows.flatMap((f) => [f, ...links(state.items, f)]).map((f) => f.id),
      ).size,
    ]),
  );
  return [...map.values()].sort(
    (a, b) =>
      rank(a.key) - rank(b.key) ||
      a.priority - b.priority ||
      (weights.get(b.key) ?? 0) - (weights.get(a.key) ?? 0) ||
      b.rows.length - a.rows.length ||
      (a.rows[0].evidence[0]?.start ?? Infinity) -
        (b.rows[0].evidence[0]?.start ?? Infinity),
  );
}
export function replyChanges(rows: Finding[], target: Finding, e: Evidence) {
  const answer = fromEvidence(e, {
    category: target.category,
    provenance: "client_reply",
    decision_key: target.decision_key,
  });
  const clashes = rows.filter(
    (r) =>
      r.approval !== "rejected" &&
      r.status === "confirmed" &&
      topic(r.statement) === topic(e.quote) &&
      r.polarity !== answer.polarity,
  );
  return { answer, clashes };
}
export function approveReply(
  state: Review,
  target: Finding,
  e: Evidence,
  full: string,
): Review {
  const { answer, clashes } = replyChanges(state.items, target, e);
  const retired = state.items.filter(
    (r) =>
      r === target ||
      (r.decision_key === target.decision_key && r.status !== "confirmed") ||
      clashes.includes(r),
  );
  const items = state.items.map((r) =>
    retired.includes(r) ? { ...r, approval: "rejected" as const } : r,
  );
  return {
    ...state,
    replies: { ...state.replies, [e.source_id]: full },
    items: [
      ...items,
      {
        ...answer,
        id: target.id + "-reply-" + answer.id,
        approval: verified(answer) ? "approved" : "pending",
      },
    ],
  };
}
