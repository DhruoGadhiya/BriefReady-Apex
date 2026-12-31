import { useState, useEffect, useId } from "react";
import { PanelLeft, HelpCircle, ArrowRight } from "lucide-react";
import type { Finding } from "./schema";

export function Hint({ label, children }: { label: string; children: string }) {
  const [open, set] = useState(false),
    id = useId();
  return (
    <span
      className="contextHint"
      onMouseEnter={() => set(true)}
      onMouseLeave={() => set(false)}
      onBlur={() => set(false)}
      onKeyDown={(e) => {
        if (e.key === "Escape") set(false);
      }}
    >
      <button
        type="button"
        aria-label={label}
        aria-expanded={open}
        aria-describedby={open ? id : undefined}
        onClick={() => set(true)}
      >
        <HelpCircle size={16} />
      </button>
      {open && (
        <span id={id} role="tooltip">
          {children}
        </span>
      )}
    </span>
  );
}

export function AnalysisProgress() {
  const [seconds, set] = useState(0);
  useEffect(() => {
    const start = Date.now();
    const t = setInterval(
      () => set(Math.floor((Date.now() - start) / 1000)),
      1000,
    );
    return () => clearInterval(t);
  }, []);
  return (
    <div className="requestSteps">
      <strong>Privacy preview prepared</strong>
      <span aria-live="off">Waiting for verified results · {seconds}s</span>
      <progress aria-label="Analysis in progress" />
      <small>
        Next, review evidence and approve commitments. You can switch to manual
        review at any time.
      </small>
    </div>
  );
}

const scenarios = [
  [
    "Booking",
    "What should happen when a customer requests a time slot?",
    "Staff approval",
    "Instant confirmation",
  ],
  [
    "Ordering",
    "How should a customer place an order?",
    "WhatsApp enquiry",
    "Cart and checkout",
  ],
  [
    "Sign-in",
    "How should visitors access the service?",
    "Guest access",
    "Login required",
  ],
  [
    "Payment",
    "How should customers pay at launch?",
    "Pay in person",
    "Online payment",
  ],
  [
    "Dashboard",
    "What should people be able to do in the dashboard?",
    "View reports",
    "Edit controls",
  ],
];
export function outcome(a: string, b: string) {
  if (!a || !b || [a, b].includes("Undecided")) return "Unresolved";
  if ([a, b].includes("Other")) return "Review custom answers";
  return a === b ? "Match" : "Mismatch";
}
export function Comparison({ copy }: { copy: (s: string) => void }) {
  const [idx, select] = useState(0),
    [builder, choose] = useState(""),
    [client, answer] = useState(""),
    [step, next] = useState(0),
    [ours, detail] = useState(""),
    [theirs, explain] = useState("");
  const [, question, ...options] = scenarios[idx];
  const result = outcome(builder, client);
  const reset = () => {
    choose("");
    answer("");
    next(0);
    detail("");
    explain("");
  };
  const value = step === 0 ? builder : client;
  const custom = step === 0 ? ours : theirs;
  return (
    <section
      className="sheet compare"
      aria-label="Independent expectation comparison"
    >
      <h2>Compare expectations</h2>
      <p>
        Record your expectation privately. Copy just the question, then enter
        the client’s answer. Nothing here is saved or added to the brief.
      </p>
      <label>
        Decision{" "}
        <select
          value={idx}
          disabled={step !== 0}
          onChange={(e) => {
            select(+e.target.value);
            reset();
          }}
        >
          {scenarios.map(([name], i) => (
            <option key={name} value={i}>
              {name}
            </option>
          ))}
        </select>
      </label>
      <h3>{question}</h3>
      {step === 1 && (
        <button onClick={() => copy(question)}>Copy neutral question</button>
      )}
      {step < 2 ? (
        <fieldset key={step}>
          <legend>
            {step === 0 ? "1 · Your private expectation" : "2 · Client answer"}
          </legend>
          {[...options, "Other", "Undecided"].map((x) => (
            <label key={x}>
              <input
                type="radio"
                name="comparison"
                checked={value === x}
                onChange={() => (step === 0 ? choose(x) : answer(x))}
              />
              {x}
            </label>
          ))}
          {value === "Other" && (
            <label>
              Describe the choice
              <input
                maxLength={300}
                value={custom}
                onChange={(e) =>
                  step === 0 ? detail(e.target.value) : explain(e.target.value)
                }
              />
            </label>
          )}
          <button
            className="primary"
            disabled={!value || (value === "Other" && !custom.trim())}
            onClick={() => next(step + 1)}
          >
            {step === 0 ? "Lock private choice" : "Compare answers"}
            <ArrowRight size={16} />
          </button>
        </fieldset>
      ) : (
        <div role="status" className="result">
          <strong>{result}</strong>
          <p>Builder · {builder === "Other" ? ours : builder}</p>
          <p>Client · {client === "Other" ? theirs : client}</p>
          <p>
            {result === "Match"
              ? "Confirm the decision with source evidence in Clarifications."
              : "Resolve the difference before quoting. No scope changes have been approved."}
          </p>
        </div>
      )}
      <button onClick={reset}>Reset comparison</button>
    </section>
  );
}
const pages = [
  "Workspace",
  "Requirements",
  "Clarifications",
  "Scope Review",
  "Final Brief",
  "Compare expectations",
];
export function ReviewNavigation({
  page,
  go,
}: {
  page: string;
  go: (t: string) => void;
}) {
  const [wide, expand] = useState(false);
  return (
    <nav
      aria-label="Project navigation"
      className={"scopeNav auditNav" + (wide ? " sideOpen" : "")}
    >
      <button
        className="sideToggle"
        aria-label={
          wide ? "Collapse navigation sidebar" : "Expand navigation sidebar"
        }
        aria-expanded={wide}
        onClick={() => expand(!wide)}
      >
        <PanelLeft size={17} />
      </button>
      {pages.map((t) => (
        <button
          key={t}
          aria-current={page === t ? "page" : undefined}
          onClick={() => go(t)}
        >
          {t}
        </button>
      ))}
    </nav>
  );
}
export function ReplyWarning({
  rows,
  reply,
  jump,
}: {
  rows: Finding[];
  reply: string;
  jump: (id: string) => void;
}) {
  const prior = rows.filter(
    (r) =>
      r.polarity === "exclude" &&
      r.status === "confirmed" &&
      /\b(payment|payments|razorpay|stripe|paypal)\b/i.test(r.statement),
  );
  const change =
    /\b(razorpay|stripe|paypal|online payments?)\b/i.test(reply) &&
    !/\b(no|not|without|exclude|don't|never)\b/i.test(reply);
  if (!change || !prior.length) return null;
  return (
    <aside className="warn" role="status">
      <strong>Possible change to excluded payments</strong>
      <p>Client reply · {reply}</p>
      {prior.map((r) => (
        <button key={r.id} onClick={() => jump(r.id)}>
          {r.statement}
        </button>
      ))}
      <p>
        Review costs and launch timing. Attach the reply to the earlier decision
        before approval.
      </p>
    </aside>
  );
}
