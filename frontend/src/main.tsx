import { Scope, Inspector } from "./ScopeViews";
import { readiness } from "./scope";
import "./refresh.css";
import { createRoot } from "react-dom/client";
import { useState, useEffect, useRef } from "react";
import * as Tabs from "@radix-ui/react-tabs";
import { Undo2, Trash2, X } from "lucide-react";
import { Input, manual, local, ai, type Mode } from "./Input";
import { Outputs } from "./Outputs";
import { Source, ReviewPane } from "./Review";
import { response, type Finding } from "./schema";
import { mask } from "./privacy";
import { blank, uid, type Review } from "./core";
import { limited, gaps, checkCoverage } from "./analysis";
import "@fontsource-variable/source-sans-3";
import "./style.css";
const api = import.meta.env.VITE_API_URL?.replace(/\/$/, "") || "";
const offline = import.meta.env.VITE_STATIC === "true" && !api;
function App() {
  const [page, route] = useState("Workspace"),
    [name, rename] = useState("Untitled project"),
    [initial, snapshot] = useState<Finding[]>([]),
    [first, remember] = useState(""),
    [width, resize] = useState(31),
    [hide, collapse] = useState(false);

  const [text, setText] = useState(""),
    [original, setOriginal] = useState(""),
    [mode, setMode] = useState<Mode>(),
    [editing, edit] = useState(true);
  const [busy, load] = useState(false),
    [slow, wake] = useState(false),
    [error, fail] = useState(""),
    [notice, notify] = useState(""),
    [configured, configure] = useState<boolean>(),
    [modelName, setModelName] = useState("");
  const [state, set] = useState<Review>(blank),
    [history, stack] = useState<Review[]>([]),
    [selected, select] = useState(""),
    [fix, repair] = useState(""),
    [tab, view] = useState("Review");
  const [toast, tell] = useState(""),
    [manualCopy, fallback] = useState(""),
    [announce, speak] = useState(""),
    [session, reset] = useState(0);
  const pending = useRef<AbortController | null>(null),
    revision = useRef(0),
    last = useRef(""),
    dialog = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    if (!offline)
      fetch(api + "/api/health", { signal: AbortSignal.timeout(100000) })
        .then((r) => (r.ok ? r.json() : null))
        .then((x) => {
          if (!x) return;
          configure(Boolean(x.model_configured));
          if (typeof x.model === "string") setModelName(x.model);
        })
        .catch(() => {});
  }, []);
  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => tell(""), 3500);
    return () => clearTimeout(t);
  }, [toast]);
  useEffect(() => {
    if (manualCopy) {
      dialog.current?.showModal();
      dialog.current?.querySelector("textarea")?.select();
    }
  }, [manualCopy]);
  function cancel() {
    pending.current?.abort();
    pending.current = null;
    load(false);
    wake(false);
  }
  function update(value: string) {
    cancel();
    revision.current++;
    setText(value);
    fail("");
  }
  function clear() {
    if (
      (text || mode) &&
      !confirm("Clear the request, all edits, replies and undo history?")
    )
      return;
    update("");
    setOriginal("");
    setMode(undefined);
    edit(true);
    set(blank());
    snapshot([]);
    remember("");
    route("Workspace");
    rename("Untitled project");
    collapse(false);
    stack([]);
    select("");
    repair("");
    notify("");
    tell("");
    speak("");
    fallback("");
    reset(session + 1);
    last.current = "";
  }
  function change(next: Review, msg = "Updated") {
    const merge = msg.startsWith("edit:");
    if (!merge || last.current !== msg) stack((h) => [...h.slice(-19), state]);
    set(next);
    last.current = msg;
    if (!merge) tell(msg);
  }
  function undo() {
    if (history.length) {
      set(history.at(-1)!);
      stack(history.slice(0, -1));
      tell("Change undone");
      last.current = "";
      repair("");
    }
  }
  useEffect(() => {
    function key(e: KeyboardEvent) {
      if (
        !editing &&
        (e.ctrlKey || e.metaKey) &&
        e.key.toLowerCase() === "z" &&
        !(e.target as HTMLElement).closest(
          "input,textarea,select,[contenteditable]",
        )
      ) {
        e.preventDefault();
        undo();
      }
    }
    window.addEventListener("keydown", key);
    return () => window.removeEventListener("keydown", key);
  });
  async function copy(s: string) {
    try {
      await navigator.clipboard.writeText(s);
      tell("Copied to clipboard");
    } catch {
      fallback(s);
    }
  }
  async function start(next: Mode, plan: ReturnType<typeof mask>) {
    if (mode && original === text && next === manual) {
      cancel();
      edit(false);
      fail("");
      setMode(manual);
      return;
    }
    if (
      mode &&
      original !== text &&
      !confirm(
        "Changing the source makes earlier evidence stale. Keep affected findings for manual verification? Cancel to return without changes.",
      )
    )
      return;
    cancel();
    fail("");
    let items: Finding[] = [],
      warning = "",
      partial = false;
    if (next === local) items = limited(text);
    if (next === ai) {
      const control = new AbortController();
      pending.current = control;
      load(true);
      const id = uid(),
        rev = revision.current;
      const timer = setTimeout(() => wake(true), 5000),
        deadline = setTimeout(() => control.abort(), 100000);
      try {
        const r = await fetch(api + "/api/analyse", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          signal: control.signal,
          body: JSON.stringify({
            request_id: id,
            source_id: "original",
            source_revision: rev,
            text: plan.text,
          }),
        });
        const json = await r.json().catch(() => null);
        if (!r.ok)
          throw new Error(
            (
              {
                invalid_input: "Check the request text.",
                too_large: "Shorten your request.",
                not_configured: "Gemini is not configured on the server.",
                rate_limited: "Too many reviews. Try again in a minute.",
                quota: "Gemini quota reached. Please try later.",
                provider_unavailable:
                  "Gemini is temporarily unavailable. Try Limited review now or retry later.",
                provider_network:
                  "The server could not reach Gemini. Try Limited review.",
                provider_access:
                  "Gemini access was denied. Check the server key and model permissions.",
                provider_request:
                  "Gemini rejected the analysis format. Try Limited review.",
                timeout: "Gemini took too long.",
                upstream_invalid: "The model returned an invalid response.",
                internal:
                  typeof json?.error?.message === "string"
                    ? json.error.message
                    : "Analysis service unavailable.",
              } as Record<string, string>
            )[json?.error?.code] ??
              (r.status === 429
                ? "Too many requests. Try again later."
                : "Analysis service unavailable."),
          );
        const result = response.safeParse(json);
        if (!result.success)
          throw new Error("The server returned an invalid response.");
        if (pending.current !== control || revision.current !== rev) return;
        if (
          result.data.request_id !== id ||
          result.data.source_revision !== rev
        )
          throw new Error("An outdated result was discarded.");
        items = checkCoverage(text, result.data.records.map(plan.recover));
        partial =
          result.data.completeness === "partial" ||
          items.some((f) => f.evidence_state !== "exact");
        if (partial)
          warning =
            "Incomplete analysis · " +
            result.data.rejected_count +
            " records rejected. Check uncertain evidence manually. Automatic gap detection is off.";
      } catch (e) {
        if (pending.current === control)
          fail(
            control.signal.aborted
              ? "Server timed out."
              : e instanceof TypeError
                ? "Cannot connect. Check your connection."
                : (e as Error).message,
          );
        return;
      } finally {
        clearTimeout(timer);
        clearTimeout(deadline);
        if (pending.current === control) cancel();
      }
    }
    if (mode) {
      const retained = state.items.filter(
        (f) =>
          !f.id.startsWith("gap-") ||
          f.approval !== "pending" ||
          f.edited_by_user,
      );
      for (const old of retained) {
        const stale = old.evidence.some(
          (e) =>
            e.source_id === "original" &&
            text.slice(e.start, e.end) !== e.quote,
        );
        const idx = items.findIndex((f) =>
          old.evidence.length > 0 && f.evidence.length > 0
            ? f.evidence[0].start === old.evidence[0].start &&
              f.evidence[0].quote === old.evidence[0].quote
            : f.id === old.id,
        );
        if (stale)
          items.push({
            ...old,
            status: "unclear",
            evidence_state: "stale",
            approval: "pending",
          });
        else if (idx >= 0) items[idx] = old;
        else if (
          old.provenance !== "client_original" ||
          old.approval !== "pending" ||
          next === manual
        )
          items.push(old);
      }
    }
    if (next !== manual && !partial) items.push(...gaps(items));
    if (!mode) {
      snapshot(items);
      remember(text);
    }
    route("Workspace");
    set({ ...state, items });
    setOriginal(text);
    setMode(next);
    notify(warning);
    edit(false);
    view(next === manual ? "Source" : "Review");
    repair("");
    select("");
    stack([]);
    last.current = "";
    tell("");
  }
  function jump(id: string, source = false) {
    if (id) {
      route("Workspace");
      if (source) collapse(false);
    }
    select(id);
    view(source ? "Source" : "Review");
    repair("");
    if (!id) return;
    requestAnimationFrame(() => {
      const mark = Array.from(
        document.querySelectorAll<HTMLElement>("mark"),
      ).find((m) => m.dataset.ids?.split(" ").includes(id));
      const row = document
        .getElementById("f-" + id)
        ?.querySelector<HTMLButtonElement>(".finding");
      const focus = source && mark ? mark : row;
      mark?.scrollIntoView({ block: "center" });
      row?.scrollIntoView({ block: "nearest" });
      focus?.focus({ preventScroll: true });
      speak(
        "Selected " +
          (document
            .getElementById("f-" + id)
            ?.querySelector("strong:last-of-type")?.textContent || "finding"),
      );
    });
  }
  const actions = {
    state,
    change,
    jump,
    copy,
    selected,
    fix,
    setFix: (s: string) => {
      repair(s);
      view("Source");
    },
  };
  return (
    <>
      <header>
        <div className="bar">
          <div className="logo">BR</div>
          <strong>BriefReady</strong>
          {editing ? (
            <span className="tag">Same Page</span>
          ) : (
            <input
              className="project"
              aria-label="Project name"
              value={name}
              onChange={(e) => rename(e.target.value)}
              maxLength={70}
            />
          )}
          <span className="grow" />
          {!editing && !!history.length && (
            <button onClick={undo}>
              <Undo2 />
              Undo
            </button>
          )}
          <button onClick={clear}>
            <Trash2 />
            Clear session
          </button>
        </div>
      </header>
      {editing ? (
        <Input
          key={session}
          {...{
            text,
            update,
            start,
            busy,
            slow,
            cancel,
            error,
            configured,
            modelName,
            offline,
          }}
          back={
            mode
              ? () => {
                  update(original);
                  edit(false);
                }
              : undefined
          }
        />
      ) : (
        <main className="workspace">
          <nav className="scopeNav">
            {[
              "Workspace",
              "Requirements",
              "Clarifications",
              "Scope Review",
              "Final Brief",
            ].map((t) => (
              <button
                key={t}
                aria-current={page === t ? "page" : undefined}
                onClick={() => {
                  route(t);
                  if (t === "Requirements") view("Review");
                }}
              >
                {t}
              </button>
            ))}
          </nav>
          <div className="row mode">
            <span>{mode}</span>
            <button className="score" onClick={() => route("Scope Review")}>
              {readiness(state).score}% specified ·{" "}
              {readiness(state).blockers.length} blocker
              {readiness(state).blockers.length === 1 ? "" : "s"}
            </button>
            {["Workspace", "Requirements"].includes(page) && (
              <div className="sizing">
                <button onClick={() => collapse(!hide)}>
                  {hide ? "Show source" : "Hide source"}
                </button>
                {!hide && (
                  <input
                    aria-label="Source panel width"
                    type="range"
                    min="25"
                    max="38"
                    value={width}
                    onChange={(e) => resize(+e.target.value)}
                  />
                )}
              </div>
            )}
            <span className="grow" />
            <button onClick={() => edit(true)}>Reanalyse</button>
          </div>
          {notice && (
            <p className="warn" role="status">
              {notice}
            </p>
          )}
          {!["Workspace", "Requirements"].includes(page) && (
            <Scope
              {...actions}
              name={name}
              original={first}
              initial={initial}
              page={page}
            />
          )}
          <Tabs.Root
            value={tab}
            onValueChange={view}
            style={{ "--sourceWidth": width + "%" } as React.CSSProperties}
            className={
              "layout " +
              (!["Workspace", "Requirements"].includes(page) ? "off " : "") +
              (hide ? "collapsed " : "") +
              (page === "Requirements" ? "requirements" : "")
            }
          >
            <Tabs.List aria-label="Workspace">
              {["Source", "Review", "Output"].map((t) => (
                <Tabs.Trigger value={t} key={t}>
                  {t}
                </Tabs.Trigger>
              ))}
            </Tabs.List>
            <Tabs.Content value="Source" forceMount className="pane source">
              <Source
                text={original}
                manual={mode === manual}
                edit={() => edit(true)}
                actions={actions}
              />
            </Tabs.Content>
            <Tabs.Content value="Review" forceMount className="pane review">
              <ReviewPane actions={actions} />
            </Tabs.Content>
            <Tabs.Content value="Output" forceMount className="pane output">
              <Inspector {...actions} />
              <Outputs {...actions} />
            </Tabs.Content>
          </Tabs.Root>
        </main>
      )}
      <div className="sr-only" aria-live="polite">
        {announce}
      </div>
      {toast && (
        <div role="status" className="toast">
          {toast}
          {!!history.length && !editing && <button onClick={undo}>Undo</button>}
          <button aria-label="Dismiss" onClick={() => tell("")}>
            <X />
          </button>
        </div>
      )}
      <dialog ref={dialog} onClose={() => fallback("")}>
        <h2>Copy manually</h2>
        <textarea
          readOnly
          rows={10}
          aria-label="Text to copy"
          value={manualCopy}
        />
        <button onClick={() => dialog.current?.close()}>Close</button>
      </dialog>
    </>
  );
}
createRoot(document.getElementById("root")!).render(<App />);
