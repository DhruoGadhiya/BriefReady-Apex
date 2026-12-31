import { ReplyWarning, Hint } from "./ReviewTools";
import { useState } from "react";
import type { Actions } from "./Outputs";
import type { Finding } from "./schema";
import { questions } from "./analysis";
import {
  live,
  readiness,
  related,
  proposals,
  resolve,
  projectBrief,
} from "./scope";
import { verified } from "./core";
import { reqCode } from "./storage";
import { ambiguityReason, dependencyRows, subtypeTag } from "./hints";
import { DependencyMap } from "./DependencyMap";
import { buildClientPayload, encodeReviewHash } from "./clientLink";

type Props = Actions & {
  name: string;
  initial: Finding[];
  original: string;
  selected: string;
};
export function Inspector({
  state,
  selected,
  change,
  jump,
  openPage,
  expert = false,
}: Actions & {
  selected: string;
  openPage?: (p: string) => void;
  expert?: boolean;
}) {
  const rows = live(state);
  const row = rows.find((f) => f.id === selected);
  const qs = questions(state);
  const q = qs.find((q) => q.rows.includes(row!));
  const links = row ? related(state, row) : [];
  const pendingVerified = rows.filter(
    (f) => verified(f) && f.approval === "pending",
  );
  const blockers = qs.filter((item) => item.priority === 0);
  const ambReason =
    row && row.status !== "confirmed" ? ambiguityReason(row.statement) : null;
  if (!row) {
    return (
      <section className="inspector nextActions">
        <b>Next actions</b>
        {!rows.length ? (
          <p>Select a phrase in Source or add a requirement to begin review.</p>
        ) : (
          <>
            <p>
              {blockers.length > 0
                ? `${blockers.length} critical blocker${blockers.length === 1 ? " needs" : "s need"} a decision before quoting.`
                : pendingVerified.length > 0
                  ? `${pendingVerified.length} verified item${pendingVerified.length === 1 ? " is" : "s are"} awaiting your approval.`
                  : qs.length > 0
                    ? `${qs.length} open question${qs.length === 1 ? "" : "s"} remain before finalizing scope.`
                    : "All current requirements are reviewed. Open Final Brief to export."}
            </p>
            <div className="row">
              {blockers[0] && (
                <button onClick={() => jump(blockers[0].rows[0].id)}>
                  Review blocker
                </button>
              )}
              {!blockers[0] && pendingVerified[0] && (
                <button onClick={() => jump(pendingVerified[0].id)}>
                  Next approval
                </button>
              )}
              {openPage && qs.length > 0 && (
                <button onClick={() => openPage("Clarifications")}>
                  Clarifications ({qs.length})
                </button>
              )}
              {openPage && (
                <button onClick={() => openPage("Final Brief")}>
                  Final Brief
                </button>
              )}
            </div>
          </>
        )}
      </section>
    );
  }
  const subtype = subtypeTag(row);
  return (
    <section className="inspector">
      <b>
        {reqCode(state.codes, row.id)} · {row.category}
        {subtype ? ` · ${subtype}` : ""}
      </b>
      <p>
        {row.conflict_group
          ? "Conflicting statements need a client decision."
          : row.condition
            ? "An unmet condition limits this requirement."
            : row.status === "missing"
              ? "No client wording settles this decision."
              : row.status === "unclear"
                ? "The wording leaves the scope or timing open."
                : row.provenance === "builder"
                  ? "Your proposal needs client evidence."
                  : row.polarity === "exclude"
                    ? "Explicitly excluded from scope."
                    : "Direct statement in the supplied text."}
      </p>
      {ambReason && <p className="ambHint">Why unclear: {ambReason}</p>}
      {row.quantity && row.category === "Commercial" && (
        <p>
          Amount · {row.quantity}
          {/[₹$€£]|\b(?:INR|USD|EUR|GBP|Rs\.?|rupees|dollars|euros|pounds)\b/i.test(
            row.statement,
          )
            ? ""
            : " · Currency unspecified"}
        </p>
      )}
      {row.dates.length > 0 && <p>Dates · {row.dates.join(", ")}</p>}
      {row.evidence.map((e) => (
        <button
          className="quote"
          key={e.start}
          onClick={() => jump(row.id, true)}
        >
          {e.quote}
        </button>
      ))}
      <p>
        <span
          className={
            "confPill " + (row.edited_by_user ? "edited" : row.evidence_state)
          }
        >
          {row.edited_by_user
            ? "Unverified edit"
            : row.evidence_state === "exact"
              ? "Exact quote"
              : row.evidence_state === "ambiguous"
                ? "Ambiguous match"
                : row.evidence_state === "stale"
                  ? "Stale evidence"
                  : "No quote"}
        </span>{" "}
        · {row.approval}
      </p>
      {expert && (
        <div className="expertMeta" aria-label="Technical metadata">
          <span>
            id={row.id.slice(0, 12)} · key={row.decision_key}
          </span>
          <span>
            actor={row.actor} · polarity={row.polarity} · source=
            {row.provenance}
          </span>
          {row.phase && <span>phase={row.phase}</span>}
          {row.quantity && <span>quantity={row.quantity}</span>}
          {row.evidence[0] && (
            <span>
              utf16={row.evidence[0].start}..{row.evidence[0].end}
            </span>
          )}
        </div>
      )}
      {q && <p>{q.label}</p>}
      {links.length > 0 && (
        <details>
          <summary>Related decisions ({links.length})</summary>
          {links.map((f) => (
            <button key={f.id} onClick={() => jump(f.id)}>
              {reqCode(state.codes, f.id)} · {f.statement}
            </button>
          ))}
        </details>
      )}
      {verified(row) && row.approval === "pending" && (
        <button
          onClick={() =>
            change(
              {
                ...state,
                items: state.items.map((x) =>
                  x === row ? { ...x, approval: "approved" } : x,
                ),
              },
              "Approved",
            )
          }
        >
          Approve finding
        </button>
      )}
    </section>
  );
}
function save(body: string, file: string) {
  const url = URL.createObjectURL(
    new Blob([body], { type: "text/plain;charset=utf-8" }),
  );
  const a = document.createElement("a");
  a.href = url;
  a.download = file;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
export function Scope({
  page,
  state,
  change,
  copy,
  jump,
  original,
  initial,
  name,
}: Props & { page: string }) {
  const [reply, set] = useState(""),
    [omit, skip] = useState<string[]>([]),
    [all, expand] = useState(false),
    [depView, setDepView] = useState<"list" | "map">("list"),
    [linkErr, setLinkErr] = useState("");
  const rows = live(state),
    score = readiness(state),
    qs = questions(state),
    answers = proposals(state, reply);
  const included = answers.filter((x) => !omit.includes(x.target.id));
  const brief = projectBrief(name, state),
    edited = state.edits.document;
  const current = edited?.value ?? brief;
  const [oldSource, ...before] = [original, ...initial.map((f) => f.statement)];
  function edit(value?: string, keep = false) {
    const edits = { ...state.edits };
    if (value === undefined) delete edits.document;
    else
      edits.document = { value, base: keep ? brief : (edited?.base ?? brief) };
    change({ ...state, edits }, "edit:document");
  }
  if (page === "Final Brief")
    return (
      <section className="sheet">
        <h2>Final brief</h2>
        <p>
          Check all manual edits before sharing. Downloads contain restored
          details.{" "}
          <Hint label="About JSON exports">
            Use Projects to export a restorable project. Final Brief JSON
            contains only the handoff.
          </Hint>
        </p>
        {edited && edited.base !== brief && (
          <div className="warn">
            The underlying review changed.{" "}
            <button onClick={() => edit(current, true)}>Keep my edit</button>{" "}
            <button onClick={() => edit()}>Use new</button>
            <details>
              <summary>Review new version</summary>
              <pre>{brief}</pre>
            </details>
          </div>
        )}
        <div className="row">
          <button className="primary" onClick={() => copy(current)}>
            Copy complete brief
          </button>
          <button onClick={() => save(current, "BriefReady.md")}>
            Download Markdown
          </button>
          <button onClick={() => window.print()}>Print / PDF</button>
          <button
            onClick={() =>
              save(
                JSON.stringify(
                  { name, brief: current, requirements: rows },
                  null,
                  2,
                ),
                "BriefReady.json",
              )
            }
          >
            Export JSON
          </button>
        </div>
        <textarea
          className="document"
          aria-label="Final project brief"
          value={current}
          onChange={(e) => edit(e.target.value)}
        />
        <pre className="printOnly">{current}</pre>
      </section>
    );
  if (page === "Clarifications") {
    const resolvedReplies = rows.filter(
      (f) => f.provenance === "client_reply",
    ).length;
    const totalQuestions = qs.length + resolvedReplies;
    return (
      <section className="sheet">
        <h2>Clarifications · {qs.length} open</h2>
        {totalQuestions > 0 && (
          <div className="clarifyBar">
            <strong>
              Clarification progress: {resolvedReplies} of {totalQuestions}{" "}
              resolved
            </strong>
            <progress
              aria-label="Clarification progress"
              value={resolvedReplies}
              max={totalQuestions}
            />
          </div>
        )}
        <p>
          Paste a reply to preview matched decisions. For other answers, open a
          finding and attach a selected phrase.
        </p>
        <textarea
          aria-label="Client clarification"
          placeholder="Paste the client’s reply…"
          value={reply}
          onChange={(e) => {
            set(e.target.value);
            skip([]);
          }}
        />
        {answers.map(({ target, e }) => (
          <label key={target.id}>
            <input
              type="checkbox"
              checked={!omit.includes(target.id)}
              onChange={() =>
                skip(
                  omit.includes(target.id)
                    ? omit.filter((x) => x !== target.id)
                    : [...omit, target.id],
                )
              }
            />{" "}
            {target.statement} → {e.quote}
          </label>
        ))}
        <ReplyWarning reply={reply} rows={rows} jump={jump} />
        {reply && !answers.length && (
          <p role="status">
            No unambiguous match. Attach the reply to an individual finding for
            review.
          </p>
        )}
        <div className="row">
          {!!included.length && (
            <button
              className="primary"
              onClick={() => {
                change(
                  resolve(state, reply, included),
                  "Clarifications approved",
                );
                set("");
                skip([]);
              }}
            >
              Approve {included.length} updates
            </button>
          )}
          {!!qs.length && (
            <button
              onClick={() =>
                copy(
                  "Hi, could you clarify these points?\n\n" +
                    qs
                      .map(
                        (q) =>
                          "- " + (state.edits["q:" + q.key]?.value ?? q.label),
                      )
                      .join("\n") +
                    "\n\nThank you!",
                )
              }
            >
              Copy questions for client
            </button>
          )}
          <button
            onClick={() => {
              const built = encodeReviewHash(buildClientPayload(name, state));
              if (!built.ok) {
                setLinkErr(built.error);
                return;
              }
              setLinkErr("");
              copy(location.origin + location.pathname + built.hash);
            }}
          >
            Copy client review link
          </button>
          <button
            onClick={() => {
              const built = encodeReviewHash(buildClientPayload(name, state));
              if (!built.ok) {
                setLinkErr(built.error);
                return;
              }
              setLinkErr("");
              location.hash = built.hash;
            }}
          >
            Preview client view
          </button>
        </div>
        {linkErr && (
          <p className="warn" role="alert">
            {linkErr}
          </p>
        )}
        <p className="hint">
          Shareable client review link stores only confirmed scope, exclusions,
          and open questions in the URL <code>#hash</code> fragment — never sent
          to a server or stored in a database.
        </p>
        {qs.slice(0, all ? undefined : 5).map((q) => {
          const key = "q:" + q.key,
            links = related(state, q.rows[0]);
          const impact = new Set([...q.rows, ...links].map((r) => r.id)).size;
          return (
            <div className="decision" key={key}>
              <div className="row">
                <strong>
                  P{q.priority} · {q.why}
                </strong>
                <span className="impactChip">
                  Affects {impact} item{impact === 1 ? "" : "s"}
                </span>
              </div>
              <textarea
                aria-label={"Question " + q.key}
                rows={1}
                value={state.edits[key]?.value ?? q.label}
                onChange={(e) =>
                  change(
                    {
                      ...state,
                      edits: {
                        ...state.edits,
                        [key]: { base: q.label, value: e.target.value },
                      },
                    },
                    "edit:" + key,
                  )
                }
              />
              <p>
                {q.rows.length} open · {links.length} suggested links
              </p>
              {[...new Set([...q.rows, ...links])].map((r) => (
                <button key={r.id} onClick={() => jump(r.id)}>
                  {r.statement}
                </button>
              ))}
            </div>
          );
        })}
        {qs.length > 5 && (
          <button onClick={() => expand(!all)}>
            {all ? "Show fewer" : "Show all questions"}
          </button>
        )}
        <h3>Client replies</h3>
        {rows.some((f) => f.provenance === "client_reply") ? (
          rows
            .filter((f) => f.provenance === "client_reply")
            .map((f) => (
              <button key={f.id} onClick={() => jump(f.id, true)}>
                {f.statement}
              </button>
            ))
        ) : (
          <p className="empty">No client replies attached yet.</p>
        )}
      </section>
    );
  }
  return (
    <section className="sheet">
      <h2>Scope readiness · {score.score}%</h2>
      <p>
        Completeness heuristic, independent of approval. Each applicable group
        earns its weight in proportion to verified decisions. Empty groups drop
        out.
      </p>
      <h3>
        {score.blockers.length} critical blocker
        {score.blockers.length === 1 ? "" : "s"}
      </h3>
      {score.blockers.map((q) => (
        <button key={q.key} onClick={() => jump(q.rows[0].id)}>
          {q.label}
        </button>
      ))}
      <p>
        {rows.filter(verified).length} verified commitments ·{" "}
        {rows.filter((f) => f.approval === "approved").length} approvals
      </p>
      {score.parts.map((g) => (
        <div className="decision" key={g.name}>
          <b>
            {g.name} · weight {g.weight} · {g.items.length - g.open.length}/
            {g.items.length} complete
          </b>
          <progress
            aria-label={g.name}
            value={g.items.length - g.open.length}
            max={g.items.length}
          />
          {g.open.map((f) => (
            <button key={f.id} onClick={() => jump(f.id)}>
              Clarify {f.statement}
            </button>
          ))}
        </div>
      ))}
      <h3>Exclusion register</h3>
      {rows.some((f) => f.polarity === "exclude") ? (
        rows
          .filter((f) => f.polarity === "exclude")
          .map((f) => {
            const clashItems = f.conflict_group
              ? rows.filter(
                  (x) => x.id !== f.id && x.conflict_group === f.conflict_group,
                )
              : [];
            return (
              <div className="decision" key={f.id}>
                <button onClick={() => jump(f.id, true)}>
                  {reqCode(state.codes, f.id)} · {f.statement} · {f.phase}{" "}
                  {f.category} · {f.conflict_group ? "Conflict" : f.status} ·{" "}
                  {f.approval}
                </button>
                {clashItems.map((c) => (
                  <button key={c.id} onClick={() => jump(c.id, true)}>
                    Conflicts with {reqCode(state.codes, c.id)}: {c.statement}
                  </button>
                ))}
              </div>
            );
          })
      ) : (
        <p className="empty">No explicit exclusions recorded yet.</p>
      )}
      <div className="row justify-between" style={{ marginTop: 14 }}>
        <h3>Dependencies and blockers</h3>
        <div
          className="modeToggle"
          role="group"
          aria-label="Dependency view mode"
        >
          <button
            aria-pressed={depView === "list"}
            onClick={() => setDepView("list")}
          >
            List
          </button>
          <button
            aria-pressed={depView === "map"}
            onClick={() => setDepView("map")}
          >
            Map
          </button>
        </div>
      </div>
      {(() => {
        const deps = dependencyRows(state);
        if (depView === "map") {
          return (
            <DependencyMap
              rows={deps}
              codes={state.codes}
              onSelect={(id) => jump(id)}
            />
          );
        }
        if (!deps.length) {
          return (
            <p className="empty">No linked blockers or dependencies found.</p>
          );
        }
        return deps.map((d) => (
          <div className="decision depRow" key={d.blocker.id}>
            <div className="row">
              <span className={"depKind " + d.kind}>
                {d.kind === "verified" ? "Verified" : "Suggested"}
              </span>
              <b>
                {reqCode(state.codes, d.blocker.id)} · {d.blocker.statement}
              </b>
            </div>
            <p>{d.reason}</p>
            <div className="row">
              {d.targets.map((t) => (
                <button key={t.id} onClick={() => jump(t.id)}>
                  Affects {reqCode(state.codes, t.id)}: {t.statement}
                </button>
              ))}
            </div>
          </div>
        ));
      })()}
      <h3>Before and after</h3>
      <details>
        <summary>Original request and initial findings</summary>
        <p>{oldSource}</p>
        {before.map((t, i) => (
          <p key={i}>
            {initial[i].status} · {t}
          </p>
        ))}
      </details>
      <div className="diffList" aria-label="Change comparison">
        {rows.map((f) => {
          const old = initial.find((i) => i.id === f.id);
          const kind =
            f.provenance === "client_reply" || !old
              ? "added"
              : old.statement !== f.statement || old.status !== f.status
                ? "modified"
                : "unchanged";
          const mark = kind === "added" ? "+" : kind === "modified" ? "~" : "=";
          const label =
            f.provenance === "client_reply"
              ? "Client reply"
              : !old
                ? "Added"
                : kind === "modified"
                  ? "Modified"
                  : f.approval === "approved"
                    ? "Approved"
                    : f.status;
          return (
            <div className={"diffRow " + kind} key={f.id}>
              <span className="diffMark" aria-hidden="true">
                {mark}
              </span>
              <span>
                <b>
                  {reqCode(state.codes, f.id)} · {label}
                </b>{" "}
                · {f.statement}
              </span>
            </div>
          );
        })}
        {state.items
          .filter((f) => f.approval === "rejected")
          .map((f) => (
            <div className="diffRow removed" key={"rem-" + f.id}>
              <span className="diffMark" aria-hidden="true">
                -
              </span>
              <span>
                <b>{reqCode(state.codes, f.id)} · Superseded / rejected</b> ·{" "}
                {f.statement}
              </span>
            </div>
          ))}
      </div>
      <details>
        <summary>Current brief</summary>
        <pre>{current}</pre>
      </details>
    </section>
  );
}
