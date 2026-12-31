import { Scope, Inspector } from "./ScopeViews";
import { readiness } from "./scope";
import "./tokens.css";
import "./refresh.css";
import { createRoot } from "react-dom/client";
import { useState, useEffect, useRef } from "react";
import * as Tabs from "@radix-ui/react-tabs";
import {
  Undo2,
  Redo2,
  Trash2,
  X,
  FolderOpen,
  HelpCircle,
  Search,
} from "lucide-react";
import { Input, manual, local, ai, type Mode } from "./Input";
import { Outputs } from "./Outputs";
import { Source, ReviewPane } from "./Review";
import { ProjectsDialog, CommandPalette, HelpDialog } from "./Dialogs";
import { ClientView } from "./ClientView";
import { decodeReviewHash, type ClientReviewPayload } from "./clientLink";
import { type GateAudit } from "./TruthGateCard";
import { response, type Finding } from "./schema";
import { mask } from "./privacy";
import { blank, uid, type Review } from "./core";
import { limited, gaps, checkCoverage, questions } from "./analysis";
import { projectBrief } from "./scope";
import {
  loadProjects,
  saveProject,
  renameSavedProject,
  duplicateSavedProject,
  deleteSavedProject,
  clearAllProjects,
  buildProjectExport,
  stableCodes,
  type SavedProject,
} from "./storage";
import "@fontsource-variable/source-sans-3";
import "./style.css";
import "./audit.css";
import { ReviewNavigation, Comparison, Hint } from "./ReviewTools";
const api = import.meta.env.VITE_API_URL?.replace(/\/$/, "") || "";
const offline = import.meta.env.VITE_STATIC === "true" && !api;
function App() {
  const [page, route] = useState("Workspace"),
    [clientPayload, setClientPayload] = useState<ClientReviewPayload | null>(
      () => decodeReviewHash(location.hash),
    ),
    [gateAudit, setGateAudit] = useState<GateAudit | null>(null),
    [projectId, setProjectId] = useState<string>(() => uid()),
    [name, rename] = useState("Untitled project"),
    [initial, snapshot] = useState<Finding[]>([]),
    [first, remember] = useState(""),
    [width, resize] = useState(31),
    [hide, collapse] = useState(false),
    [expert, setExpert] = useState(false);
  const [projects, setProjects] = useState<SavedProject[]>(() =>
      loadProjects(),
    ),
    [projectsOpen, setProjectsOpen] = useState(false),
    [paletteOpen, setPaletteOpen] = useState(false),
    [helpOpen, setHelpOpen] = useState(false),
    [defaultMasking, setDefaultMasking] = useState(true);

  const [text, setText] = useState(""),
    [original, setOriginal] = useState(""),
    [mode, setMode] = useState<Mode>(),
    [editing, edit] = useState(true);
  const [busy, load] = useState(false),
    [slow, wake] = useState(false),
    [error, fail] = useState(""),
    [notice, notify] = useState(""),
    [configured, configure] = useState<boolean>(),
    [modelName, setModelName] = useState(""),
    [secondaryProvider, setSecondaryProvider] = useState(""),
    [allowFallback, setAllowFallback] = useState(false);
  const [state, set] = useState<Review>(blank),
    [history, stack] = useState<Review[]>([]),
    [future, setFuture] = useState<Review[]>([]),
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
    dialog = useRef<HTMLDialogElement>(null),
    layoutRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const onHash = () => setClientPayload(decodeReviewHash(location.hash));
    window.addEventListener("hashchange", onHash);
    return () => window.removeEventListener("hashchange", onHash);
  }, []);
  useEffect(() => {
    if (!offline)
      fetch(api + "/api/health", { signal: AbortSignal.timeout(100000) })
        .then((r) => (r.ok ? r.json() : null))
        .then((x) => {
          if (!x) return;
          configure(Boolean(x.model_configured));
          if (typeof x.model === "string") setModelName(x.model);
          if (
            x.secondary_configured &&
            typeof x.secondary_provider === "string"
          )
            setSecondaryProvider(x.secondary_provider);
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
    setAllowFallback(false);
    update("");
    setOriginal("");
    setMode(undefined);
    edit(true);
    set(blank());
    setGateAudit(null);
    setProjectId(uid());
    snapshot([]);
    remember("");
    route("Workspace");
    rename("Untitled project");
    collapse(false);
    stack([]);
    setFuture([]);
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
    setFuture([]);
    set({ ...next, codes: stableCodes(next.items, next.codes ?? state.codes) });
    last.current = msg;
    if (!merge) tell(msg);
  }
  function undo() {
    if (history.length) {
      const prev = history.at(-1)!;
      setFuture((f) => [state, ...f.slice(0, 19)]);
      set(prev);
      stack(history.slice(0, -1));
      tell("Change undone");
      last.current = "";
      repair("");
    }
  }
  function redo() {
    if (future.length) {
      const next = future[0];
      stack((h) => [...h.slice(-19), state]);
      set(next);
      setFuture(future.slice(1));
      tell("Change redone");
      last.current = "";
      repair("");
    }
  }
  function startResize(e: React.PointerEvent<HTMLDivElement>) {
    e.preventDefault();
    const container = layoutRef.current;
    if (!container) return;
    const rect = container.getBoundingClientRect();
    function onMove(ev: PointerEvent) {
      const pct = Math.round(((ev.clientX - rect.left) / rect.width) * 100);
      resize(Math.max(22, Math.min(45, pct)));
    }
    function onUp() {
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerup", onUp);
    }
    window.addEventListener("pointermove", onMove);
    window.addEventListener("pointerup", onUp);
  }
  function saveCurrentProject(): string | null {
    const res = saveProject({
      id: projectId,
      name,
      text,
      original,
      first,
      mode,
      initial,
      state: { ...state, codes: stableCodes(state.items, state.codes) },
    });
    if (!res.ok) return res.error;
    setProjects(res.projects);
    tell("Project saved locally");
    return null;
  }
  function restoreProject(p: SavedProject) {
    cancel();
    setProjectId(p.id);
    rename(p.name);
    setText(p.text);
    setOriginal(p.original);
    remember(p.first);
    setMode(p.mode);
    snapshot(p.initial);
    set({
      ...p.state,
      codes: stableCodes(p.state.items, p.state.codes),
    });
    edit(!p.mode);
    route("Workspace");
    stack([]);
    setFuture([]);
    select("");
    repair("");
    notify("");
    tell("Project opened");
  }
  function exportCurrentJson() {
    const payload = buildProjectExport({
      id: projectId,
      name,
      text,
      original,
      first,
      mode,
      initial,
      state,
    });
    const url = URL.createObjectURL(
      new Blob([JSON.stringify(payload, null, 2)], {
        type: "application/json;charset=utf-8",
      }),
    );
    const a = document.createElement("a");
    a.href = url;
    a.download = "BriefReady.project.json";
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    tell("Project JSON exported");
  }
  useEffect(() => {
    function key(e: KeyboardEvent) {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setPaletteOpen((v) => !v);
        return;
      }
      if (
        !editing &&
        (e.ctrlKey || e.metaKey) &&
        !(e.target as HTMLElement).closest(
          "input,textarea,select,[contenteditable]",
        )
      ) {
        const k = e.key.toLowerCase();
        if (k === "z" && e.shiftKey) {
          e.preventDefault();
          redo();
        } else if (k === "y") {
          e.preventDefault();
          redo();
        } else if (k === "z") {
          e.preventDefault();
          undo();
        }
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
      partial = false,
      usedModel = next === manual ? "manual" : "local-rules",
      rejectedCount = 0;
    const t0 = performance.now();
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
            ...(plan.automatic && allowFallback && secondaryProvider
              ? { allow_fallback: true }
              : {}),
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
                secondary_unavailable:
                  "Neither provider could complete this request. Use limited or manual review.",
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
        usedModel = result.data.model;
        rejectedCount = result.data.rejected_count;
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
    const measuredMs = performance.now() - t0;
    const hasCurrency = (s: string) =>
      /[₹$€£]|\b(?:INR|USD|EUR|GBP|Rs\.?|rupees|dollars|euros|pounds)\b/i.test(
        s,
      );
    setGateAudit({
      model: usedModel,
      completeness: partial ? "partial" : "complete",
      totalItems: items.length,
      exactQuotes: items.filter((f) => f.evidence_state === "exact").length,
      rejectedCount,
      localRecovered: items.filter((f) => f.coverage).length,
      exclusions: items.filter((f) => f.polarity === "exclude").length,
      ambiguities: items.filter(
        (f) => f.status === "unclear" && f.evidence.length > 0,
      ).length,
      conflicts: items.filter((f) => Boolean(f.conflict_group)).length,
      currencyUnspecified: items.filter(
        (f) =>
          f.category === "Commercial" &&
          Boolean(f.quantity) &&
          !hasCurrency(f.statement),
      ).length,
      elapsedMs: next === ai ? measuredMs : 0,
    });
    if (!mode) {
      snapshot(items);
      remember(text);
    }
    route("Workspace");
    set({ ...state, items, codes: stableCodes(items, state.codes) });
    setOriginal(text);
    setMode(next);
    notify(
      usedModel.startsWith("groq:")
        ? "Gemini was unavailable. Groq processed the masked request. " +
            warning
        : warning,
    );
    edit(false);
    view(next === manual ? "Source" : "Review");
    repair("");
    select("");
    stack([]);
    setFuture([]);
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
  const commands = [
    ...[
      "Workspace",
      "Requirements",
      "Clarifications",
      "Scope Review",
      "Final Brief",
      "Compare expectations",
    ].map((t) => ({
      id: "nav:" + t,
      group: "Navigate",
      label: "Open " + t,
      run: () => {
        if (mode) {
          edit(false);
          route(t);
          if (t === "Requirements") view("Review");
        } else tell("Analyse or review a request first");
      },
    })),
    {
      id: "act:save",
      group: "Projects",
      label: "Save current project locally",
      run: () => {
        if (!text && !mode) {
          tell("Enter a request first");
          return;
        }
        const err = saveCurrentProject();
        if (err) fail(err);
      },
    },
    {
      id: "act:projects",
      group: "Projects",
      label: "Open saved projects",
      run: () => setProjectsOpen(true),
    },
    {
      id: "act:export-json",
      group: "Export",
      label: "Export project JSON",
      run: () => {
        if (!text && !mode) {
          tell("Nothing to export yet");
          return;
        }
        exportCurrentJson();
      },
    },
    {
      id: "act:copy-brief",
      group: "Export",
      label: "Copy complete brief",
      run: () => copy(state.edits.document?.value ?? projectBrief(name, state)),
    },
    {
      id: "act:copy-questions",
      group: "Export",
      label: "Copy client questions",
      run: () => {
        const qs = questions(state);
        if (!qs.length) {
          tell("No open questions");
          return;
        }
        copy(
          "Hi, could you clarify these points?\n\n" +
            qs
              .map((q) => "- " + (state.edits["q:" + q.key]?.value ?? q.label))
              .join("\n") +
            "\n\nThank you!",
        );
      },
    },
    {
      id: "act:toggle-source",
      group: "Workspace",
      label: hide ? "Show source panel" : "Hide source panel",
      run: () => collapse(!hide),
    },
    {
      id: "act:undo",
      group: "Edit",
      label: "Undo last change",
      run: undo,
    },
    {
      id: "act:redo",
      group: "Edit",
      label: "Redo last change",
      run: redo,
    },
    {
      id: "act:help",
      group: "Help",
      label: "Help, shortcuts & privacy",
      run: () => setHelpOpen(true),
    },
  ];
  if (clientPayload) {
    return (
      <>
        <header>
          <div className="bar">
            <div className="logo">BR</div>
            <strong>BriefReady</strong>
            <span className="tag">Client Review</span>
          </div>
        </header>
        <ClientView
          payload={clientPayload}
          onCopy={copy}
          onExit={() => {
            window.history.replaceState(
              null,
              "",
              location.pathname + location.search,
            );
            setClientPayload(null);
          }}
        />
        {toast && (
          <div role="status" className="toast">
            {toast}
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
          <button
            className="barIcon"
            aria-label="Command palette"
            aria-keyshortcuts="Control+k Meta+k"
            title="Command palette (Ctrl+K)"
            onClick={() => setPaletteOpen(true)}
          >
            <Search />
            <span className="btnLabel">Command palette</span>
          </button>
          <button
            className="barIcon"
            aria-label="Projects"
            onClick={() => setProjectsOpen(true)}
          >
            <FolderOpen />
            <span className="btnLabel">Projects</span>
          </button>
          {!editing && !!history.length && (
            <button className="barIcon" aria-label="Undo" onClick={undo}>
              <Undo2 />
              <span className="btnLabel">Undo</span>
            </button>
          )}
          {!editing && !!future.length && (
            <button className="barIcon" aria-label="Redo" onClick={redo}>
              <Redo2 />
              <span className="btnLabel">Redo</span>
            </button>
          )}
          <button
            className="barIcon"
            aria-label="Help and privacy"
            onClick={() => setHelpOpen(true)}
          >
            <HelpCircle />
            <span className="btnLabel">Help</span>
          </button>
          <button onClick={clear}>
            <Trash2 />
            <span className="btnLabel">Clear session</span>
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
            secondaryProvider,
            allowFallback,
            onToggleFallback: setAllowFallback,
            defaultMasking,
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
          <ReviewNavigation
            page={page}
            go={(t) => {
              route(t);
              if (t === "Requirements") view("Review");
            }}
          />
          <div className="row mode">
            <span>{mode}</span>
            <button className="score" onClick={() => route("Scope Review")}>
              {readiness(state).score}% specified ·{" "}
              {readiness(state).blockers.length} blocker
              {readiness(state).blockers.length === 1 ? "" : "s"}
            </button>
            <Hint label="About readiness">
              Readiness measures specified scope. Approval is separate. Open
              Scope Review for weights and blockers.
            </Hint>
            {["Workspace", "Requirements"].includes(page) && (
              <div className="sizing">
                <button onClick={() => collapse(!hide)}>
                  {hide ? "Show source" : "Hide source"}
                </button>
              </div>
            )}
            <div
              className="modeToggle"
              role="group"
              aria-label="Review detail level"
            >
              <button aria-pressed={!expert} onClick={() => setExpert(false)}>
                Guided
              </button>
              <button aria-pressed={expert} onClick={() => setExpert(true)}>
                Expert
              </button>
            </div>
            <span className="grow" />
            <button onClick={() => edit(true)}>Reanalyse</button>
          </div>
          {notice && (
            <p className="warn" role="status">
              {notice}
            </p>
          )}
          <div className="compareWrap" hidden={page !== "Compare expectations"}>
            <Comparison key={projectId} copy={copy} />
          </div>
          {!["Workspace", "Requirements", "Compare expectations"].includes(
            page,
          ) && (
            <Scope
              {...actions}
              name={name}
              original={first}
              initial={initial}
              page={page}
            />
          )}
          <Tabs.Root
            ref={layoutRef}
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
            {!hide && ["Workspace", "Requirements"].includes(page) && (
              <div
                role="separator"
                aria-orientation="vertical"
                aria-label="Resize source panel"
                aria-valuemin={22}
                aria-valuemax={45}
                aria-valuenow={width}
                tabIndex={0}
                className="splitter"
                onPointerDown={startResize}
                onKeyDown={(e) => {
                  if (e.key === "ArrowLeft") {
                    e.preventDefault();
                    resize((w) => Math.max(22, w - 2));
                  } else if (e.key === "ArrowRight") {
                    e.preventDefault();
                    resize((w) => Math.min(45, w + 2));
                  }
                }}
              />
            )}
            <Tabs.Content value="Review" forceMount className="pane review">
              <ReviewPane actions={actions} expert={expert} audit={gateAudit} />
            </Tabs.Content>
            <Tabs.Content value="Output" forceMount className="pane output">
              <Inspector {...actions} openPage={route} expert={expert} />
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
      <ProjectsDialog
        open={projectsOpen}
        onClose={() => setProjectsOpen(false)}
        projects={projects}
        currentId={projectId}
        canSave={Boolean(text || mode)}
        onSave={saveCurrentProject}
        onOpen={restoreProject}
        onRename={(id, nextName) => {
          const res = renameSavedProject(id, nextName);
          if (!res.ok) return res.error;
          setProjects(res.projects);
          if (id === projectId) rename(nextName);
          return null;
        }}
        onDuplicate={(id) => {
          const res = duplicateSavedProject(id);
          if (!res.ok) return res.error;
          setProjects(res.projects);
          return null;
        }}
        onDelete={(id) => {
          const res = deleteSavedProject(id);
          if (!res.ok) return res.error;
          setProjects(res.projects);
          return null;
        }}
        onClearAll={() => {
          const res = clearAllProjects();
          if (!res.ok) return res.error;
          setProjects([]);
          return null;
        }}
        onExportCurrent={exportCurrentJson}
        onImport={restoreProject}
      />
      <CommandPalette
        open={paletteOpen}
        onClose={() => setPaletteOpen(false)}
        commands={commands}
        onLoadSample={(label, value) => {
          if (
            (text || mode) &&
            !confirm(`Replace current text with "${label}" sample?`)
          )
            return;
          update(value);
          edit(true);
          tell("Loaded sample: " + label);
        }}
      />
      <HelpDialog
        open={helpOpen}
        onClose={() => setHelpOpen(false)}
        defaultMasking={defaultMasking}
        onToggleDefaultMasking={setDefaultMasking}
        aiConfigured={configured}
        modelName={modelName}
        secondaryProvider={secondaryProvider}
        savedCount={projects.length}
        onClearSaved={() => {
          const res = clearAllProjects();
          if (res.ok) setProjects([]);
        }}
      />
    </>
  );
}
createRoot(document.getElementById("root")!).render(<App />);
