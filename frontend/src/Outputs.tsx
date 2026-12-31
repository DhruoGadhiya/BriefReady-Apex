import { useState } from "react";
import { ArrowUp, ArrowDown, Copy, Link2, ChevronDown } from "lucide-react";
import { verified, type Review } from "./core";

import { questions } from "./analysis";
export type Actions = {
  state: Review;
  change: (s: Review, notice?: string) => void;
  jump: (id: string, source?: boolean) => void;
  copy: (s: string) => void;
};
export function Outputs({ state, change, jump, copy }: Actions) {
  const [all, setAll] = useState(false);
  const qs = questions(state);
  const kept = state.items.filter((f) => f.approval !== "rejected");
  const approved = kept.filter((f) => verified(f) && f.approval === "approved");
  const proposals = kept.filter(
    (f) =>
      f.provenance === "builder" &&
      f.status === "confirmed" &&
      f.approval === "approved",
  );
  const included = approved.filter((f) => f.polarity === "include");
  const sections = [
    ["Agreed scope", included],
    ["Assumptions", proposals],
    [
      "Still to be confirmed",
      kept.filter((f) => f.status !== "confirmed" || f.approval === "pending"),
    ],
    [
      "Deliverables",
      included.filter(
        (f) =>
          f.actor !== "client" &&
          ["Deliverables", "Features", "Content"].includes(f.category),
      ),
    ],
    ["Client responsibilities", included.filter((f) => f.actor === "client")],
    ["Excluded", approved.filter((f) => f.polarity === "exclude")],
    ["Client questions", qs.map((q) => q.rows[0])],
  ] as const;
  const blocks = sections.map(([title, items], n) => {
    const lines = items.map((f, i) => {
      const q = n === 6 ? qs[i] : undefined;
      const key = q ? "q:" + q.key : (n < 3 ? "brief:" : "list:") + f.id;
      const base =
        q?.label ??
        (n === 2 ? f.statement + " — To be confirmed" : f.statement);
      const edit = state.edits[key];
      return {
        base,
        value: edit?.value ?? base,
        dirty: !!edit && edit.base !== base,
        f,
        q,
        key,
      };
    });
    return {
      title,
      lines,
      plain:
        title +
        "\n" +
        (lines.map((l) => "- " + l.value).join("\n") || "To be confirmed"),
    };
  });
  const brief =
    "Project brief\n\n" +
    blocks
      .slice(0, 3)
      .map((b) => b.plain)
      .join("\n\n");
  const checklist =
    "Deliverables checklist\n\n" +
    blocks
      .slice(3, 6)
      .map((b) => b.plain)
      .join("\n\n");
  const message = qs.length
    ? "Hi, could you clarify the following before I finalise the brief?\n\n" +
      blocks[6].lines.map((l) => "- " + l.value).join("\n") +
      "\n\nThank you!"
    : "";
  function reorder(index: number, d: number) {
    const order = qs.map((q) => q.key);
    order.splice(index + d, 0, ...order.splice(index, 1));
    change({ ...state, order }, "Question moved");
  }
  function section(index: number) {
    const { lines, title } = blocks[index];
    return (
      <div key={title} className="section">
        {index !== 6 && <h4>{title}</h4>}
        {!lines.length && (
          <p className="empty">
            {index === 6 ? "No open questions yet." : "To be confirmed"}
          </p>
        )}
        {lines
          .slice(0, index === 6 && !all ? 4 : undefined)
          .map(({ base, value, dirty, f, q, key }, i) => {
            function update(next?: string, reset = false) {
              const edits = { ...state.edits };
              if (next === undefined) delete edits[key];
              else
                edits[key] = {
                  base: reset ? base : (edits[key]?.base ?? base),
                  value: next,
                };
              change(
                { ...state, edits },
                reset || next === undefined ? "Draft updated" : "edit:" + key,
              );
            }
            return (
              <div className="line" key={key}>
                {q && (
                  <div className="row">
                    <b className={"p" + q.priority}>P{q.priority}</b>
                    <span className="grow">{q.why}</span>
                    {i > 0 && (
                      <button
                        className="icon"
                        aria-label="Move up"
                        onClick={() => reorder(i, -1)}
                      >
                        <ArrowUp />
                      </button>
                    )}
                    {i < qs.length - 1 && (
                      <button
                        className="icon"
                        aria-label="Move down"
                        onClick={() => reorder(i, 1)}
                      >
                        <ArrowDown />
                      </button>
                    )}
                  </div>
                )}
                <div className="row">
                  <textarea
                    rows={1}
                    aria-label={"Edit " + title + " line " + (i + 1)}
                    value={value}
                    onChange={(e) => update(e.target.value)}
                  />
                  <button
                    className="icon"
                    title={
                      f.status === "missing" ? "Show decision" : "Show source"
                    }
                    aria-label={
                      (f.status === "missing"
                        ? "Show decision "
                        : "Show source ") +
                      (i + 1) +
                      " in " +
                      title
                    }
                    onClick={() => jump(f.id, f.status !== "missing")}
                  >
                    <Link2 />
                  </button>
                </div>
                {dirty && (
                  <div className="warn">
                    New wording available — {base}
                    <div className="row">
                      <button onClick={() => update(value, true)}>
                        Keep my edit
                      </button>
                      <button onClick={() => update()}>Use new</button>
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        {index === 6 && lines.length > 4 && (
          <button onClick={() => setAll(!all)}>
            <ChevronDown />
            {all ? "Show fewer" : "Show all " + lines.length + " questions"}
          </button>
        )}
      </div>
    );
  }
  return (
    <>
      <div className="paneTitle">
        <h2>Draft output</h2>
        <button
          className="primary"
          onClick={() => copy([brief, checklist, blocks[6].plain].join("\n\n"))}
        >
          <Copy />
          Copy all
        </button>
      </div>
      <p className="hint">
        Edit any line. Manual edits are not checked against the source.
      </p>
      {(
        [
          ["Brief", "Copy brief", brief, [0, 1, 2]],
          ["Deliverables checklist", "Copy checklist", checklist, [3, 4, 5]],
          ["Client questions", "Copy questions", blocks[6].plain, [6]],
        ] as const
      ).map(([title, label, plain, indices]) => (
        <section key={title}>
          <div className="groupTitle">
            <h3>{title}</h3>
            <button aria-label={label} onClick={() => copy(plain)}>
              <Copy />
              Copy
            </button>
          </div>
          {indices.map(section)}
        </section>
      ))}
      {message && (
        <details>
          <summary>Client-ready message</summary>
          <p className="whitespace-pre-wrap">{message}</p>
          <button onClick={() => copy(message)}>
            <Copy />
            Copy message
          </button>
        </details>
      )}
    </>
  );
}
