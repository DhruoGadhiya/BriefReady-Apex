import { z } from "zod";
import { schema, type Finding } from "./schema";
import type { Edit, Review } from "./core";
import type { Mode } from "./Input";

export const STORAGE_KEY = "briefready.projects.v1";
const MAX_PROJECTS = 25;
const MAX_IMPORT_BYTES = 500_000;

const editSchema: z.ZodType<Edit> = z.object({
  base: z.string(),
  value: z.string(),
});

const reviewSchema: z.ZodType<Review> = z.object({
  items: z.array(schema),
  edits: z.record(z.string(), editSchema),
  order: z.array(z.string()),
  replies: z.record(z.string(), z.string()),
  codes: z.record(z.string(), z.string()).optional(),
});

export const savedProjectSchema = z.object({
  schemaVersion: z.literal(1),
  id: z.string().min(1).max(120),
  name: z.string().min(1).max(70),
  updatedAt: z.string().min(1),
  text: z.string().max(12000),
  original: z.string().max(12000),
  first: z.string().max(12000),
  mode: z
    .enum([
      "Manual review",
      "AI-assisted review",
      "Limited rule-based review — not AI analysis",
    ])
    .optional(),
  initial: z.array(schema),
  state: reviewSchema,
});

export type SavedProject = z.infer<typeof savedProjectSchema>;

export function stableCodes(
  items: Finding[],
  existing: Record<string, string> = {},
): Record<string, string> {
  const next: Record<string, string> = { ...existing };
  let max = 0;
  for (const val of Object.values(next)) {
    const m = /^REQ-(\d+)$/.exec(val);
    if (m) max = Math.max(max, Number(m[1]));
  }
  for (const item of items) {
    if (!next[item.id]) {
      max += 1;
      next[item.id] = "REQ-" + String(max).padStart(3, "0");
    }
  }
  return next;
}

export function reqCode(
  codes: Record<string, string> | undefined,
  id: string,
): string {
  return codes?.[id] ?? "REQ-" + id.slice(0, 8);
}

function readAll(): SavedProject[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    const arr = z.array(savedProjectSchema).safeParse(parsed);
    return arr.success ? arr.data : [];
  } catch {
    return [];
  }
}

function writeAll(list: SavedProject[]): { ok: true } | { ok: false; error: string } {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(list.slice(0, MAX_PROJECTS)));
    return { ok: true };
  } catch {
    return {
      ok: false,
      error: "Browser storage is unavailable or full. Export JSON to keep a copy.",
    };
  }
}

export function loadProjects(): SavedProject[] {
  return readAll().sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
}

export function saveProject(
  project: Omit<SavedProject, "schemaVersion" | "updatedAt">,
): { ok: true; projects: SavedProject[]; saved: SavedProject } | { ok: false; error: string } {
  const entry: SavedProject = {
    ...project,
    name: project.name.trim().slice(0, 70) || "Untitled project",
    schemaVersion: 1,
    updatedAt: new Date().toISOString(),
  };
  const next = [entry, ...readAll().filter((p) => p.id !== entry.id)].slice(
    0,
    MAX_PROJECTS,
  );
  const res = writeAll(next);
  if (!res.ok) return res;
  return { ok: true, projects: next, saved: entry };
}

export function renameSavedProject(
  id: string,
  name: string,
): { ok: true; projects: SavedProject[] } | { ok: false; error: string } {
  const clean = name.trim().slice(0, 70) || "Untitled project";
  const next = readAll().map((p) =>
    p.id === id ? { ...p, name: clean, updatedAt: new Date().toISOString() } : p,
  );
  const res = writeAll(next);
  if (!res.ok) return res;
  return { ok: true, projects: next };
}

export function duplicateSavedProject(
  id: string,
): { ok: true; projects: SavedProject[] } | { ok: false; error: string } {
  const list = readAll();
  const target = list.find((p) => p.id === id);
  if (!target) return { ok: false, error: "Project not found." };
  const copy: SavedProject = {
    ...target,
    id: crypto.randomUUID(),
    name: (target.name + " (copy)").slice(0, 70),
    updatedAt: new Date().toISOString(),
  };
  const next = [copy, ...list].slice(0, MAX_PROJECTS);
  const res = writeAll(next);
  if (!res.ok) return res;
  return { ok: true, projects: next };
}

export function deleteSavedProject(
  id: string,
): { ok: true; projects: SavedProject[] } | { ok: false; error: string } {
  const next = readAll().filter((p) => p.id !== id);
  const res = writeAll(next);
  if (!res.ok) return res;
  return { ok: true, projects: next };
}

export function clearAllProjects(): { ok: true } | { ok: false; error: string } {
  try {
    localStorage.removeItem(STORAGE_KEY);
    return { ok: true };
  } catch {
    return { ok: false, error: "Could not clear browser storage." };
  }
}

export function buildProjectExport(input: {
  id: string;
  name: string;
  text: string;
  original: string;
  first: string;
  mode?: Mode;
  initial: Finding[];
  state: Review;
}): SavedProject {
  return {
    schemaVersion: 1,
    id: input.id,
    name: input.name.trim().slice(0, 70) || "Untitled project",
    updatedAt: new Date().toISOString(),
    text: input.text,
    original: input.original,
    first: input.first,
    mode: input.mode,
    initial: input.initial,
    state: {
      ...input.state,
      codes: stableCodes(input.state.items, input.state.codes),
    },
  };
}

export function parseImportedProject(
  raw: string,
): { ok: true; project: SavedProject } | { ok: false; error: string } {
  if (raw.length > MAX_IMPORT_BYTES) {
    return { ok: false, error: "Project file exceeds 500 KB limit." };
  }
  let parsed: unknown;
  try {
    parsed = JSON.parse(raw);
  } catch {
    return { ok: false, error: "Invalid JSON file." };
  }
  const result = savedProjectSchema.safeParse(parsed);
  if (!result.success) {
    return {
      ok: false,
      error: "File does not match the BriefReady project schema (v1).",
    };
  }
  const project = result.data;
  return {
    ok: true,
    project: {
      ...project,
      state: {
        ...project.state,
        codes: stableCodes(project.state.items, project.state.codes),
      },
    },
  };
}
