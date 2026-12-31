import { useRef, useState } from "react";
import {
  ArrowRight,
  Check,
  CheckCheck,
  CircleCheck,
  CircleDashed,
  CircleHelp,
  FilePenLine,
  Plus,
  Quote,
  Undo2,
} from "lucide-react";
import type { Actions } from "./Outputs";
import { anchor, uid, verified, finding } from "./core";
import { fromEvidence, approveReply, replyChanges } from "./analysis";
import { segmentSpans } from "./privacy";
import { categories, states, type Finding, type Evidence } from "./schema";
import { reqCode } from "./storage";
import { TruthGateCard, type GateAudit } from "./TruthGateCard";
import {
  EXTENDED_CATEGORIES,
  UNIFIED_LABELS,
  UNIFIED_STATES,
  extendedCategory,
  subtypeTag,
  unifiedState,
} from "./hints";
type Props = Actions & {
  selected: string;
  fix: string;
  setFix: (s: string) => void;
};
function Uncovered({ text, items }: { text: string; items: Finding[] }) {
  const remaining = segmentSpans(text, items).filter(
    (s) =>
      !s.ids.length &&
      /[\p{L}\p{N}]/u.test(
        s.text.replace(
          /\b(build|create|design|make|a|an|the|with|and|for|my|to|please|i|we|want|need|including)\b/gi,
          "",
        ),
      ),
  );
  if (!remaining.length) return null;
  return (
    <details className="hint">
      <summary>Unlinked text ({remaining.length})</summary>
      <p>
        Check these passages. Use Select a phrase to add any missing
        requirement.
      </p>
      {remaining.map((s) => (
        <blockquote key={s.start}>{s.text.trim()}</blockquote>
      ))}
    </details>
  );
}
function Badge({ status }: { status: Finding["status"] }) {
  const Icon = {
    confirmed: CircleCheck,
    unclear: CircleHelp,
    missing: CircleDashed,
  }[status];
  return (
    <span className={"badge " + status}>
      <Icon />
      {status}
    </span>
  );
}
function Options({
  f,
  patch,
}: {
  f: Finding;
  patch: (p: Partial<Finding>) => void;
}) {
  return (
    <div className="grid grid-cols-2 gap-2">
      {(["category", "status", "actor", "polarity"] as const).map((k) => (
        <label key={k}>
          {k === "actor" ? "Owner" : k}
          <select value={f[k]} onChange={(e) => patch({ [k]: e.target.value })}>
            {{
              category: categories,
              status: states,
              actor: ["unknown", "client", "builder"],
              polarity: ["include", "exclude"],
            }[k].map((v) => (
              <option value={v} key={v}>
                {v}
              </option>
            ))}
          </select>
        </label>
      ))}
    </div>
  );
}
export function Source({
  text,
  manual,
  edit,
  actions,
}: {
  text: string;
  manual: boolean;
  edit: () => void;
  actions: Props;
}) {
  const { state, change, selected, jump, fix, setFix } = actions;
  const box = useRef<HTMLTextAreaElement>(null);
  const [marks, show] = useState(true),
    [heat, highlight] = useState(true);
  const [error, warn] = useState(""),
    [choices, choose] = useState<string[]>([]);
  const target = state.items.find((f) => f.id === fix);
  const openAmbiguities = state.items.filter(
    (f) => f.approval !== "rejected" && f.status === "unclear" && f.evidence.length > 0,
  ).length;
  const resolvedAmbiguities = state.items.filter(
    (f) => f.approval === "rejected" && f.status === "unclear",
  ).length;
  function add() {
    const b = box.current!,
      e = anchor(text, b.selectionStart, b.selectionEnd);
    if (!e.quote.trim()) {
      warn("Select words in the original request first.");
      return;
    }
    const row = fromEvidence(
      e,
      target ? { id: target.id, category: target.category } : undefined,
    );
    change(
      {
        ...state,
        items: target
          ? state.items.map((x) => (x === target ? row : x))
          : [...state.items, row],
      },
      target ? "Evidence replaced" : "Selection added",
    );
    setFix("");
    warn("");
    jump(row.id);
  }
  return (
    <>
      <div className="paneTitle">
        <h2>Original request</h2>
        <button onClick={edit}>
          <FilePenLine />
          Edit
        </button>
      </div>
      <div className="legend">
        <Badge status="confirmed" />
        <span className="statePill excluded">Excluded</span>
        <span className="statePill conflict">Blocker</span>
        <Badge status="unclear" />
        <span className={"ambSummary" + (openAmbiguities === 0 ? " done" : "")}>
          {openAmbiguities} open · {resolvedAmbiguities} resolved
        </span>
      </div>
      <div className="row toggles">
        <label>
          <input
            type="checkbox"
            checked={marks}
            onChange={() => show(!marks)}
          />{" "}
          Evidence
        </label>
        <label>
          <input
            type="checkbox"
            checked={heat}
            onChange={() => highlight(!heat)}
          />{" "}
          Ambiguity
        </label>
        <button onClick={() => actions.copy(text)}>Copy original</button>
      </div>
      {!manual && <Uncovered text={text} items={state.items} />}
      {Object.entries({ original: text, ...state.replies }).map(
        ([key, value], i) => (
          <div key={key}>
            {i > 0 && <h3>Client reply {i}</h3>}
            <div className="sourceText">
              {segmentSpans(
                value,
                state.items.filter((f) =>
                  f.status === "unclear" ? heat : marks,
                ),
                key,
              ).map((seg) => {
                const active = seg.ids.includes(selected),
                  f = state.items.find(
                    (x) => x.id === (active ? selected : seg.ids[0]),
                  );
                const markKind = !f
                  ? ""
                  : f.conflict_group || f.condition
                    ? "blocker"
                    : f.status === "unclear"
                      ? ["Design"].includes(f.category) ||
                        /\b(?:maybe|might|later|optional|perhaps|if possible|shayad|baad mein)\b/i.test(
                          f.statement,
                        )
                        ? "pref"
                        : "unclear"
                      : f.polarity === "exclude"
                        ? "excluded"
                        : f.status;
                const markTitle = !f
                  ? undefined
                  : markKind === "blocker"
                    ? "Blocker or condition — resolve before quoting"
                    : markKind === "excluded"
                      ? "Explicitly excluded from scope"
                      : markKind === "pref"
                        ? "Preference or tentative wording"
                        : markKind === "unclear"
                          ? "Unclear — clarification needed"
                          : "Confirmed quote";
                return f ? (
                  <mark
                    key={seg.start}
                    data-ids={seg.ids.join(" ")}
                    role="button"
                    tabIndex={0}
                    title={markTitle}
                    className={markKind + (active ? " current" : "")}
                    onKeyDown={(e) => {
                      if (e.key === "Enter" || e.key === " ") {
                        e.preventDefault();
                        e.currentTarget.click();
                      }
                    }}
                    onClick={() => {
                      if (seg.ids.length > 1) choose(seg.ids);
                      else jump(f.id);
                    }}
                  >
                    {seg.text}
                  </mark>
                ) : (
                  seg.text
                );
              })}
            </div>
          </div>
        ),
      )}
      {!!choices.length && (
        <div className="note">
          Choose a finding
          {state.items
            .filter((r) => choices.includes(r.id))
            .map((r) => (
              <button
                key={r.id}
                onClick={() => {
                  choose([]);
                  jump(r.id);
                }}
              >
                {r.category} · {r.statement}
              </button>
            ))}
        </div>
      )}
      {fix || (manual && !state.items.length) ? (
        <div className="note">
          <label>
            {target ? "Replace supporting quote" : "Select source text"}
            <textarea
              ref={box}
              aria-label="Select source text"
              readOnly
              value={text}
              rows={6}
            />
          </label>
          <p>Highlight a phrase with your mouse, touch or Shift + arrows.</p>
          {error && <p role="alert">{error}</p>}
          <div className="row">
            <button className="primary" onClick={add}>
              {target ? "Replace quote" : "Add selection"}
            </button>
            {!!fix && (
              <button
                onClick={() => {
                  setFix("");
                  warn("");
                }}
              >
                Cancel
              </button>
            )}
          </div>
        </div>
      ) : (
        <button onClick={() => setFix("new")}>
          <Plus />
          Select a phrase
        </button>
      )}
      <p className="hint">
        Choose a highlight to inspect its finding. Missing decisions have no
        source quote.
      </p>
    </>
  );
}
function Reply({ f, state, change }: { f: Finding } & Actions) {
  const [reply, set] = useState(""),
    [selection, select] = useState<Evidence>();
  const id = useRef(uid());
  const check = selection && replyChanges(state.items, f, selection);
  return (
    <details>
      <summary>Attach client reply</summary>
      <label>
        Paste a reply, then select the answer
        <textarea
          rows={3}
          value={reply}
          onChange={(e) => {
            set(e.target.value);
            select(undefined);
          }}
          onSelect={(e) => {
            const b = e.currentTarget;
            const ev = anchor(
              reply,
              b.selectionStart,
              b.selectionEnd,
              id.current,
            );
            select(ev.quote.trim() ? ev : undefined);
          }}
        />
      </label>
      {selection && check && (
        <>
          <p>Selected answer · {selection.quote}</p>
          {!!check.clashes.length && (
            <div className="warn" role="alert">
              Scope change — the earlier decision stands until you approve this
              change.
              {check.clashes.map((r) => (
                <blockquote key={r.id}>{r.statement}</blockquote>
              ))}
              <blockquote>{selection.quote}</blockquote>
            </div>
          )}
          <button
            onClick={() => {
              change(
                approveReply(state, f, selection, reply),
                "Reply attached",
              );
              set("");
              select(undefined);
              id.current = uid();
            }}
          >
            {check.clashes.length
              ? "Approve scope change"
              : verified(check.answer)
                ? "Approve reply"
                : "Keep as unclear"}
          </button>
        </>
      )}
    </details>
  );
}
export function ReviewPane({
  actions,
  expert = false,
  audit = null,
}: {
  actions: Props;
  expert?: boolean;
  audit?: GateAudit | null;
}) {
  const { state, change, selected, jump, setFix } = actions;
  const [proposal, set] = useState(""),
    [kind, setKind] = useState<"missing" | "confirmed">("missing");
  const active = state.items.filter((f) => f.approval !== "rejected");
  const [query, search] = useState(""),
    [filter, choose] = useState("All"),
    [sort, order] = useState("Status");
  const visible = active.filter((f) => {
    if (f.id === selected) return true;
    const ext = extendedCategory(f);
    const uState = unifiedState(f);
    const matchesQuery = (f.statement + " " + f.category + " " + ext + " " + reqCode(state.codes, f.id))
      .toLowerCase()
      .includes(query.toLowerCase());
    if (!matchesQuery) return false;
    if (filter === "All") return true;
    if (filter.startsWith("cat:")) return ext === filter.slice(4);
    if (filter.startsWith("state:")) return uState === filter.slice(6);
    return (
      filter === f.status ||
      (filter === "Conflicts" && Boolean(f.conflict_group)) ||
      (filter === "Exclusions" && f.polarity === "exclude") ||
      (filter === "Proposals" &&
        f.provenance === "builder" &&
        f.status === "confirmed") ||
      (filter === "Needs review" && f.approval === "pending")
    );
  });
  const sorted =
    sort === "Status"
      ? states.flatMap((s) => visible.filter((f) => f.status === s))
      : visible.sort((a, b) =>
          sort === "Category"
            ? a.category.localeCompare(b.category)
            : (a.evidence[0]?.start ?? Infinity) -
              (b.evidence[0]?.start ?? Infinity),
        );
  const waiting = sorted.filter((f) => f.approval === "pending");
  const bulk = waiting.filter(verified);
  const rejected = state.items.filter((r) => r.approval === "rejected");
  function move(rows: Finding[], d = 1) {
    if (rows.length) {
      const i = rows.findIndex((r) => r.id === selected);
      jump(rows[(i + d + rows.length) % rows.length].id);
    }
  }
  function replace(f: Finding, p: Partial<Finding>, msg = "Finding updated") {
    change(
      {
        ...state,
        items: state.items.map((x) =>
          x === f ? { ...x, approval: "pending", ...p } : x,
        ),
      },
      msg,
    );
  }
  return (
    <>
      <div className="paneTitle">
        <h2>Requirement review</h2>
        {!!waiting.length && (
          <button onClick={() => move(waiting)}>
            Next unresolved
            <ArrowRight />
          </button>
        )}
      </div>
      <div className="legend">
        {states.map((s) => (
          <div key={s}>
            <Badge status={s} />{" "}
            <b>
              {
                active.filter(
                  (x) =>
                    x.status === s &&
                    (s !== "confirmed" || x.provenance !== "builder"),
                ).length
              }
            </b>
          </div>
        ))}
      </div>
      {audit && <TruthGateCard audit={audit} />}
      <div className="filters">
        <input
          aria-label="Search requirements"
          placeholder="Search requirements…"
          value={query}
          onChange={(e) => {
            search(e.target.value);
            jump("");
          }}
        />
        <select
          aria-label="Filter requirements"
          value={filter}
          onChange={(e) => {
            choose(e.target.value);
            jump("");
          }}
        >
          <option value="All">All</option>
          <optgroup label="7-state classification">
            {UNIFIED_STATES.map((st) => (
              <option key={st} value={"state:" + st}>
                {UNIFIED_LABELS[st]}
              </option>
            ))}
          </optgroup>
          <optgroup label="17 categories">
            {EXTENDED_CATEGORIES.map((cat) => (
              <option key={cat} value={"cat:" + cat}>
                {cat}
              </option>
            ))}
          </optgroup>
          <optgroup label="Quick views">
            <option value="Needs review">Awaiting approval</option>
            <option value="Proposals">Proposals</option>
          </optgroup>
        </select>
        <select
          aria-label="Sort requirements"
          value={sort}
          onChange={(e) => order(e.target.value)}
        >
          {["Status", "Source", "Category"].map((x) => (
            <option key={x}>{x}</option>
          ))}
        </select>
      </div>
      {!!bulk.length && (
        <button
          className="wide"
          onClick={() =>
            change(
              {
                ...state,
                items: state.items.map((f) =>
                  bulk.includes(f) ? { ...f, approval: "approved" } : f,
                ),
              },
              "Verified items approved",
            )
          }
        >
          <CheckCheck />
          Approve all verified ({bulk.length})
        </button>
      )}
      {!active.length && (
        <p className="empty">
          No project requirements found yet. Select a phrase in Source, or add a
          decision below.
        </p>
      )}
      {sorted.map((f) => {
        const open = selected === f.id;
        const proposal = f.provenance === "builder" && f.status === "confirmed";
        const uState = unifiedState(f);
        return (
          <article
            id={"f-" + f.id}
            className={f.status + (open ? " selected" : "")}
            key={f.id}
          >
            <button
              className="finding"
              aria-expanded={open}
              onKeyDown={(e) => {
                if (["ArrowDown", "ArrowUp"].includes(e.key)) {
                  e.preventDefault();
                  move(sorted, e.key === "ArrowDown" ? 1 : -1);
                }
              }}
              onClick={() => jump(open ? "" : f.id)}
            >
              <span className="row">
                {proposal ? (
                  <span className="statePill assumption">Assumption</span>
                ) : (
                  <Badge status={f.status} />
                )}
                {expert && (
                  <span className="reqId">{reqCode(state.codes, f.id)}</span>
                )}
                {f.category}
                {expert && subtypeTag(f) && (
                  <span className="subTag">{subtypeTag(f)}</span>
                )}
                {uState === "excluded" && (
                  <span className="statePill excluded">Excluded</span>
                )}
                {uState === "conflict" && (
                  <span className="statePill conflict">Conflict</span>
                )}
                {uState === "needs_review" && (
                  <span className="statePill needs_review">Needs review</span>
                )}
                {expert && (
                  <span
                    className={
                      "confPill " +
                      (f.edited_by_user ? "edited" : f.evidence_state)
                    }
                  >
                    {f.edited_by_user
                      ? "Unverified edit"
                      : f.evidence_state === "exact"
                        ? "Exact quote"
                        : f.evidence_state === "ambiguous"
                          ? "Ambiguous match"
                          : f.evidence_state === "stale"
                            ? "Stale evidence"
                            : "No quote"}
                  </span>
                )}
              </span>
              <strong>{f.statement}</strong>
              {f.coverage && <small>Local source check</small>}
              <small>
                {f.approval === "approved" ? (
                  <>
                    <Check />
                    Approved
                  </>
                ) : verified(f) ? (
                  "Awaiting your approval"
                ) : f.conflict_group ? (
                  "Conflict · review both statements"
                ) : f.condition ? (
                  "Conditional · needs clarification"
                ) : f.evidence_state === "ambiguous" ||
                  f.evidence_state === "stale" ? (
                  "Evidence " + f.evidence_state
                ) : proposal ? (
                  "Proposal"
                ) : f.status === "unclear" ? (
                  "Needs clarification"
                ) : (
                  "To be confirmed"
                )}
                {f.actor !== "unknown" ? " · " + f.actor : ""}
                {f.provenance === "client_reply" ? " · Client reply" : ""}
              </small>
            </button>
            {verified(f) && f.approval === "pending" && (
              <button
                className="approve"
                onClick={() => replace(f, { approval: "approved" }, "Approved")}
              >
                <Check />
                Approve
              </button>
            )}
            {open && (
              <div className="inside">
                {f.evidence.map((e) => (
                  <button
                    className="quote"
                    key={e.start}
                    onClick={() => jump(f.id, true)}
                  >
                    <Quote />
                    {e.quote}
                  </button>
                ))}
                {f.conflict_group &&
                  state.items
                    .filter(
                      (x) =>
                        x.id !== f.id && x.conflict_group === f.conflict_group,
                    )
                    .map((x) => (
                      <blockquote key={x.id}>
                        Conflicts with “{x.statement}”
                      </blockquote>
                    ))}
                {f.condition && <p>Condition · {f.condition}</p>}
                {f.edited_by_user && (
                  <p className="warn">
                    Your wording — not checked against the client's words
                  </p>
                )}
                <label>
                  Finding
                  <textarea
                    value={f.statement}
                    rows={2}
                    onChange={(e) =>
                      replace(
                        f,
                        {
                          statement: e.target.value,
                          provenance: "builder",
                          edited_by_user: true,
                        },
                        "edit:row" + f.id,
                      )
                    }
                  />
                </label>
                <Options
                  f={f}
                  patch={(p) =>
                    replace(f, {
                      ...p,
                      ...(p.actor || p.polarity
                        ? { edited_by_user: true, provenance: "builder" }
                        : {}),
                      ...(p.status === "missing"
                        ? {
                            evidence: [],
                            evidence_state: "none",
                            provenance: "builder",
                          }
                        : {}),
                      ...(p.status === "confirmed" &&
                      (f.conflict_group || f.condition || !f.evidence.length)
                        ? { provenance: "builder", edited_by_user: true }
                        : {}),
                    })
                  }
                />
                <div className="row">
                  {proposal &&
                    f.approval === "pending" &&
                    f.statement.trim() && (
                      <button
                        onClick={() =>
                          replace(f, { approval: "approved" }, "Proposal saved")
                        }
                      >
                        Save as proposal
                      </button>
                    )}
                  {f.approval === "approved" && (
                    <button onClick={() => replace(f, {})}>Reopen</button>
                  )}
                  <button onClick={() => setFix(f.id)}>Fix source</button>
                  <button
                    onClick={() =>
                      replace(f, { approval: "rejected" }, "Finding rejected")
                    }
                  >
                    Reject
                  </button>
                  <button
                    onClick={() =>
                      change(
                        { ...state, items: state.items.filter((r) => r !== f) },
                        "Finding removed",
                      )
                    }
                  >
                    Remove
                  </button>
                </div>
                <Reply key={f.id} f={f} {...actions} />
              </div>
            )}
          </article>
        );
      })}
      <details>
        <summary>Add decision or proposal</summary>
        <label>
          Type
          <select
            value={kind}
            onChange={(e) => setKind(e.target.value as typeof kind)}
          >
            <option value="missing">Missing decision</option>
            <option value="confirmed">Builder proposal</option>
          </select>
        </label>
        <label>
          Details
          <textarea value={proposal} onChange={(e) => set(e.target.value)} />
        </label>
        {proposal.trim() && (
          <button
            onClick={() => {
              const row = finding(undefined, {
                status: kind,
                statement: proposal,
                approval: kind === "confirmed" ? "approved" : "pending",
                edited_by_user: true,
              });
              change({ ...state, items: [...state.items, row] }, "Added");
              set("");
              jump(row.id);
            }}
          >
            Add to review
          </button>
        )}
      </details>
      {!!rejected.length && (
        <details>
          <summary>Rejected or superseded ({rejected.length})</summary>
          {rejected.map((r) => (
            <p key={r.id}>
              {r.statement}{" "}
              <button onClick={() => replace(r, {})}>
                <Undo2 />
                Restore
              </button>
            </p>
          ))}
        </details>
      )}
    </>
  );
}
