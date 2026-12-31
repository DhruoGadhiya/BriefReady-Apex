import { z } from "zod";
import type { Review } from "./core";
import { verified } from "./core";
import { questions } from "./analysis";
import { live } from "./scope";

const MAX_HASH_LENGTH = 8000;

export const clientReviewSchema = z.object({
  v: z.literal(1),
  title: z.string().min(1).max(70),
  agreed: z.array(z.string().max(400)).max(40),
  exclusions: z.array(z.string().max(400)).max(30),
  questions: z
    .array(
      z.object({
        key: z.string().min(1).max(80),
        label: z.string().min(1).max(400),
        priority: z.number().int().min(0).max(2),
        why: z.string().max(240),
      }),
    )
    .max(30),
});

export type ClientReviewPayload = z.infer<typeof clientReviewSchema>;

function toBase64Url(bytes: Uint8Array): string {
  let binary = "";
  for (let i = 0; i < bytes.length; i++) binary += String.fromCharCode(bytes[i]);
  return btoa(binary).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

function fromBase64Url(input: string): Uint8Array {
  const normalized = input.replace(/-/g, "+").replace(/_/g, "/");
  const padded = normalized + "=".repeat((4 - (normalized.length % 4)) % 4);
  const binary = atob(padded);
  const out = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) out[i] = binary.charCodeAt(i);
  return out;
}

export function buildClientPayload(
  title: string,
  state: Review,
): ClientReviewPayload {
  const approved = live(state).filter(
    (f) => verified(f) && f.approval === "approved",
  );
  const qs = questions(state).map((q) => ({
    key: q.key.slice(0, 80),
    label: (state.edits["q:" + q.key]?.value ?? q.label).slice(0, 400),
    priority: q.priority,
    why: q.why.slice(0, 240),
  }));
  return {
    v: 1,
    title: title.trim().slice(0, 70) || "Project review",
    agreed: approved
      .filter((f) => f.polarity === "include")
      .map((f) =>
        (state.edits["brief:" + f.id]?.value ?? f.statement).slice(0, 400),
      )
      .slice(0, 40),
    exclusions: approved
      .filter((f) => f.polarity === "exclude")
      .map((f) =>
        (state.edits["list:" + f.id]?.value ?? f.statement).slice(0, 400),
      )
      .slice(0, 30),
    questions: qs.slice(0, 30),
  };
}

export function encodeReviewHash(
  payload: ClientReviewPayload,
): { ok: true; hash: string } | { ok: false; error: string } {
  const json = JSON.stringify(payload);
  const encoded = toBase64Url(new TextEncoder().encode(json));
  if (encoded.length > MAX_HASH_LENGTH) {
    return {
      ok: false,
      error:
        "This brief is too long for a URL review link. Copy questions directly instead.",
    };
  }
  return { ok: true, hash: "#review=" + encoded };
}

export function decodeReviewHash(hash: string): ClientReviewPayload | null {
  if (!hash.startsWith("#review=")) return null;
  const raw = hash.slice("#review=".length);
  if (!raw || raw.length > MAX_HASH_LENGTH) return null;
  try {
    const json = new TextDecoder().decode(fromBase64Url(raw));
    const parsed = JSON.parse(json);
    const result = clientReviewSchema.safeParse(parsed);
    return result.success ? result.data : null;
  } catch {
    return null;
  }
}

export function formatClientReply(
  payload: ClientReviewPayload,
  answers: Record<string, string>,
): string {
  return payload.questions
    .map((q) => answers[q.key]?.trim() ?? "")
    .filter(Boolean)
    .map((line) => (/[.!?]$/.test(line) ? line : line + "."))
    .join(" ");
}
