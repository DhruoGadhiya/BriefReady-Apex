import { useEffect, useRef, useState } from "react";
import {
  Copy,
  Download,
  FolderOpen,
  HelpCircle,
  Plus,
  Search,
  Trash2,
  Upload,
  X,
} from "lucide-react";
import type { SavedProject } from "./storage";
import { parseImportedProject } from "./storage";
import { samples } from "./Input";
import { readiness } from "./scope";

export function ProjectsDialog({
  open,
  onClose,
  projects,
  currentId,
  canSave,
  onSave,
  onOpen,
  onRename,
  onDuplicate,
  onDelete,
  onClearAll,
  onExportCurrent,
  onImport,
}: {
  open: boolean;
  onClose: () => void;
  projects: SavedProject[];
  currentId: string;
  canSave: boolean;
  onSave: () => string | null;
  onOpen: (p: SavedProject) => void;
  onRename: (id: string, name: string) => string | null;
  onDuplicate: (id: string) => string | null;
  onDelete: (id: string) => string | null;
  onClearAll: () => string | null;
  onExportCurrent: () => void;
  onImport: (p: SavedProject) => void;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  const fileRef = useRef<HTMLInputElement>(null);
  const [error, setError] = useState("");
  const [editingId, setEditingId] = useState("");
  const [draftName, setDraftName] = useState("");

  useEffect(() => {
    const dlg = ref.current;
    if (!dlg) return;
    if (open && !dlg.open) dlg.showModal();
    if (!open && dlg.open) dlg.close();
    if (open) {
      setError("");
      setEditingId("");
    }
  }, [open]);

  return (
    <dialog
      ref={ref}
      className="modalWide"
      aria-label="Saved projects"
      onClose={onClose}
    >
      <div className="modalHead">
        <h2>
          <FolderOpen />
          Projects
        </h2>
        <button className="icon" aria-label="Close projects" onClick={onClose}>
          <X />
        </button>
      </div>
      <p className="hint">
        Saved locally in this browser only (opt-in). Nothing is uploaded unless
        you run AI analysis.
      </p>
      {error && (
        <p className="warn" role="alert">
          {error}
        </p>
      )}
      <div className="row" style={{ marginBottom: 14 }}>
        <button
          className="primary"
          disabled={!canSave}
          onClick={() => {
            const err = onSave();
            setError(err ?? "");
          }}
        >
          <Plus />
          Save current
        </button>
        <button disabled={!canSave} onClick={onExportCurrent}>
          <Download />
          Export JSON
        </button>
        <button onClick={() => fileRef.current?.click()}>
          <Upload />
          Import JSON
        </button>
        <input
          ref={fileRef}
          type="file"
          accept=".json,application/json"
          className="sr-only"
          aria-label="Import project JSON"
          onChange={async (e) => {
            const file = e.target.files?.[0];
            e.target.value = "";
            if (!file) return;
            const raw = await file.text();
            const parsed = parseImportedProject(raw);
            if (!parsed.ok) {
              setError(parsed.error);
              return;
            }
            setError("");
            onImport(parsed.project);
            onClose();
          }}
        />
        {!!projects.length && (
          <button
            onClick={() => {
              if (!confirm("Delete all locally saved projects?")) return;
              const err = onClearAll();
              setError(err ?? "");
            }}
          >
            <Trash2 />
            Clear all
          </button>
        )}
      </div>
      {!projects.length ? (
        <p className="empty">
          No saved projects yet. Click Save current to keep a local snapshot
          across refreshes.
        </p>
      ) : (
        <div className="projectList">
          {projects.map((p) => {
            const score = readiness(p.state);
            const active = p.id === currentId;
            return (
              <div className={"projectRow" + (active ? " active" : "")} key={p.id}>
                <div className="projectMeta">
                  {editingId === p.id ? (
                    <form
                      className="row"
                      onSubmit={(e) => {
                        e.preventDefault();
                        const err = onRename(p.id, draftName);
                        setError(err ?? "");
                        setEditingId("");
                      }}
                    >
                      <input
                        aria-label="New project name"
                        value={draftName}
                        maxLength={70}
                        onChange={(e) => setDraftName(e.target.value)}
                      />
                      <button type="submit">Save</button>
                      <button type="button" onClick={() => setEditingId("")}>
                        Cancel
                      </button>
                    </form>
                  ) : (
                    <>
                      <strong>
                        {p.name}
                        {active ? " (open)" : ""}
                      </strong>
                      <small>
                        {p.state.items.length} items · {score.score}% specified
                        · {new Date(p.updatedAt).toLocaleString()}
                      </small>
                    </>
                  )}
                </div>
                {editingId !== p.id && (
                  <div className="row">
                    <button
                      onClick={() => {
                        onOpen(p);
                        onClose();
                      }}
                    >
                      Open
                    </button>
                    <button
                      onClick={() => {
                        setEditingId(p.id);
                        setDraftName(p.name);
                      }}
                    >
                      Rename
                    </button>
                    <button
                      onClick={() => {
                        const err = onDuplicate(p.id);
                        setError(err ?? "");
                      }}
                    >
                      <Copy />
                      Duplicate
                    </button>
                    <button
                      aria-label={"Delete " + p.name}
                      onClick={() => {
                        const err = onDelete(p.id);
                        setError(err ?? "");
                      }}
                    >
                      <Trash2 />
                    </button>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </dialog>
  );
}

export type CommandItem = {
  id: string;
  group: string;
  label: string;
  run: () => void;
};

export function CommandPalette({
  open,
  onClose,
  commands,
  onLoadSample,
}: {
  open: boolean;
  onClose: () => void;
  commands: CommandItem[];
  onLoadSample: (label: string, text: string) => void;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const [query, setQuery] = useState("");
  const [cursor, setCursor] = useState(0);

  const all: CommandItem[] = [
    ...commands,
    ...samples.map(([label, value]) => ({
      id: "sample:" + label,
      group: "Samples",
      label: "Load sample: " + label,
      run: () => onLoadSample(label, value),
    })),
  ];

  const filtered = all.filter((c) =>
    (c.group + " " + c.label).toLowerCase().includes(query.toLowerCase()),
  );

  useEffect(() => {
    const dlg = ref.current;
    if (!dlg) return;
    if (open && !dlg.open) {
      setQuery("");
      setCursor(0);
      dlg.showModal();
      requestAnimationFrame(() => inputRef.current?.focus());
    }
    if (!open && dlg.open) dlg.close();
  }, [open]);

  function exec(item: CommandItem | undefined) {
    if (!item) return;
    onClose();
    item.run();
  }

  return (
    <dialog
      ref={ref}
      className="modalPalette"
      aria-label="Command palette"
      onClose={onClose}
    >
      <div className="paletteSearch">
        <Search />
        <input
          ref={inputRef}
          aria-label="Search commands"
          placeholder="Type a command or sample project…"
          value={query}
          onChange={(e) => {
            setQuery(e.target.value);
            setCursor(0);
          }}
          onKeyDown={(e) => {
            if (e.key === "ArrowDown") {
              e.preventDefault();
              setCursor((c) =>
                filtered.length ? (c + 1) % filtered.length : 0,
              );
            } else if (e.key === "ArrowUp") {
              e.preventDefault();
              setCursor((c) =>
                filtered.length
                  ? (c - 1 + filtered.length) % filtered.length
                  : 0,
              );
            } else if (e.key === "Enter") {
              e.preventDefault();
              exec(filtered[cursor]);
            }
          }}
        />
        <button className="icon" aria-label="Close palette" onClick={onClose}>
          <X />
        </button>
      </div>
      <div className="paletteList" role="listbox">
        {!filtered.length ? (
          <p className="empty">No matching commands.</p>
        ) : (
          filtered.map((item, idx) => (
            <button
              key={item.id}
              role="option"
              aria-selected={idx === cursor}
              className={"paletteItem" + (idx === cursor ? " active" : "")}
              onMouseEnter={() => setCursor(idx)}
              onClick={() => exec(item)}
            >
              <span>{item.label}</span>
              <small>{item.group}</small>
            </button>
          ))
        )}
      </div>
    </dialog>
  );
}

export function HelpDialog({
  open,
  onClose,
  defaultMasking = true,
  onToggleDefaultMasking,
  aiConfigured,
  modelName,
  secondaryProvider,
  savedCount = 0,
  onClearSaved,
}: {
  open: boolean;
  onClose: () => void;
  defaultMasking?: boolean;
  onToggleDefaultMasking?: (v: boolean) => void;
  aiConfigured?: boolean;
  modelName?: string;
  secondaryProvider?: string;
  savedCount?: number;
  onClearSaved?: () => void;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const dlg = ref.current;
    if (!dlg) return;
    if (open && !dlg.open) dlg.showModal();
    if (!open && dlg.open) dlg.close();
  }, [open]);

  return (
    <dialog
      ref={ref}
      className="modalWide"
      aria-label="Help and privacy"
      onClose={onClose}
    >
      <div className="modalHead">
        <h2>
          <HelpCircle />
          Help, settings & privacy
        </h2>
        <button className="icon" aria-label="Close help" onClick={onClose}>
          <X />
        </button>
      </div>
      <h3>Settings</h3>
      <div className="decision">
        {onToggleDefaultMasking && (
          <label className="switch">
            <input
              type="checkbox"
              checked={defaultMasking}
              onChange={(e) => onToggleDefaultMasking(e.target.checked)}
            />
            Enable automatic privacy masking by default on new projects
          </label>
        )}
        <p>
          AI status:{" "}
          <strong>
            {aiConfigured
              ? `Connected (${modelName && modelName !== "custom" ? modelName : "Gemini"})`
              : aiConfigured === false
                ? "Not configured (local rules active)"
                : "Static / checking"}
          </strong>
          {secondaryProvider ? ` · Optional fallback: ${secondaryProvider}` : ""}
        </p>
        {onClearSaved && (
          <div className="row">
            <span>Saved local projects: {savedCount}</span>
            {savedCount > 0 && (
              <button
                onClick={() => {
                  if (confirm("Delete all locally saved projects?")) onClearSaved();
                }}
              >
                Clear saved projects
              </button>
            )}
          </div>
        )}
      </div>
      <h3>Keyboard shortcuts</h3>
      <ul className="helpList">
        <li>
          <kbd>Ctrl</kbd>/<kbd>Cmd</kbd> + <kbd>K</kbd> — Open command palette
        </li>
        <li>
          <kbd>Ctrl</kbd>/<kbd>Cmd</kbd> + <kbd>Z</kbd> — Undo review change
        </li>
        <li>
          <kbd>Ctrl</kbd>/<kbd>Cmd</kbd> + <kbd>Shift</kbd> + <kbd>Z</kbd> or{" "}
          <kbd>Ctrl</kbd> + <kbd>Y</kbd> — Redo review change
        </li>
        <li>
          <kbd>↑</kbd> / <kbd>↓</kbd> — Move between findings in Requirement
          review
        </li>
        <li>
          <kbd>←</kbd> / <kbd>→</kbd> — Resize desktop Source panel divider when
          focused
        </li>
      </ul>
      <h3>7-state guide</h3>
      <ul className="helpList">
        <li>
          <strong>Confirmed</strong> — Backed by exact client wording with no
          conflict or condition.
        </li>
        <li>
          <strong>Unclear</strong> — Ambiguous, tentative, or conditional
          wording requiring clarification.
        </li>
        <li>
          <strong>Missing</strong> — Important gap not addressed in the source
          text.
        </li>
        <li>
          <strong>Assumption</strong> — Builder-authored proposal (never treated
          as client-confirmed automatically).
        </li>
        <li>
          <strong>Conflict</strong> — Contradictory requirements that block
          quoting.
        </li>
        <li>
          <strong>Excluded</strong> — Explicitly ruled out by the client (kept
          under Out of scope).
        </li>
        <li>
          <strong>Needs review</strong> — Ambiguous/stale evidence or manual
          edit requiring human verification.
        </li>
      </ul>
      <h3>Privacy & data handling</h3>
      <p>
        Active sessions live in memory and clear on refresh unless you
        explicitly click <strong>Save current</strong> inside Projects (stored
        in browser <code>localStorage</code> only). Automatic privacy masking
        runs before AI requests are sent, and local rules / manual review never
        leave your browser.
      </p>
      <p>
        On the Gemini free tier, Google may use submitted text to improve
        products and human reviewers may inspect it. Use fictional text for
        demos and manual review for confidential client work.
      </p>
    </dialog>
  );
}
