# Processing and API

The app has a stateless Python service and a browser editor. The editor holds the canonical textarea string, undo snapshots, selected reply phrases, mask tokens and output overrides in memory. It does not persist the request. Reload discards the session. Copying leaves content on the OS clipboard.

1. Input.tsx and privacy.ts identify each occurrence independently. A boundary map records positions before and after each replacement. Internal token offsets cannot resolve. The preview is the exact outgoing text.
2. On a connected build the page requests GET /api/health once. It returns status, version and model_configured. For analysis POST JSON to /api/analyse. See [the shared example](../contracts/audit.json). Send request_id, source_revision, source_id set to original, and text. Each explicit attempt makes at most one server-side Gemini Interactions call. The model receives only the masked string in an untrusted JSON envelope. No tools, automatic continuation or stored interaction. The default is gemini-3.5-flash-lite. Google documents the [model](https://aistudio.google.com/docs/models/gemini-3.5-flash-lite), [structured responses](https://aistudio.google.com/docs/structured-output) and [free tier](https://aistudio.google.com/docs/pricing). Actual availability depends on project and quota.
3. The response includes request and revision, mode, model, completeness, rejected_count, warnings and records. gate.py validates each candidate with Pydantic. The statement must equal an exact source substring. Prefix and suffix disambiguate repeats. Python examines surrounding context before accepting a phrase, retaining conditions, explicit exclusions, dates and owners. A topic conflict leaves both statements unclear. UTF-16 offsets are half-open. The browser verifies each recovered substring again. No generated paraphrase becomes a confirmed fact.
4. analysis.ts handles limited review and context gaps, groups open decisions, then ranks by priority, number of linked findings and position. Partial analysis suppresses automatic gaps. The editor derives the draft from approval state. It tracks overrides by finding or decision key, so changing one line preserves unrelated edits. Replies require an explicit selection and review. The last 20 review changes are undoable. Reanalysis starts a new history.
5. Errors use error.code, error.message, error.retryable. Invalid input (400), oversized payload (413), disallowed origin (403), rate_limited or quota (429), timeout (504), upstream_invalid (502), not_configured (503) and internal (500) keep the source available. The browser can cancel, retry or stay local.

## Security and limits

The browser limits input to 12,000 UTF-16 units and the server accepts at most 12,000 characters and 80,000 request bytes. The server streams the request with a deadline. No request text goes into application logs. FastAPI adds `Referrer-Policy: no-referrer` and `X-Content-Type-Options: nosniff` (matching `frontend/vercel.json`). CORS uses a trimmed explicit origin list. Set TRUSTED_PROXY_HOPS only behind an ingress that appends verified client addresses. Configure Uvicorn with --no-proxy-headers there. Test spoofing resistance against the actual ingress before relying on those limits. Default rolling limits are 5 requests per peer and 24 globally each minute per process. No cross-worker coordination. The HTTPX provider timeout is 50 seconds (10-second connect), the server request deadline is 60 seconds, and the browser deadline is 100 seconds.

Google’s [terms](https://aistudio.google.com/docs/terms) require adult API users and allow review and product improvement for unpaid usage. Confirm eligibility, local availability and billing status before enabling AI. Use fictional inputs. Review manually for confidential text. Masking is imperfect, especially for names, unusual currency formats and local identifiers. The browser restores values for review and copy. Clearing the session cannot retract prior sends or clear external clipboards. The static build has no AI endpoint.

English heuristics can miss paraphrases, unusual punctuation, multilingual text, implicit conditions and cross-sentence dependencies. Conditional cases require judgement. Manual edits are unchecked. Exact matching is evidence of wording, never a semantic guarantee.

## Backend module structure

- `backend/main.py`: FastAPI app entrypoint, CORS, security headers, static mount and backward-compatible re-exports.
- `backend/config.py`: environment configuration (`GEMINI_API_KEY`, `GEMINI_MODEL`, optional `GROQ_API_KEY` / `GROQ_MODEL`, `ALLOWED_ORIGINS`, RPM limits, proxy hops).
- `backend/logging_utils.py`: allowlisted structured JSON logging (zero request text or secrets) and in-memory aggregate latency metrics (`GET /api/metrics`).
- `backend/schemas/`: Pydantic request (`requests.py`) and response (`responses.py`) contracts.
- `backend/providers/`: independent `gemini.py` (single bounded retry on transient `502`/`503`/transport errors), opt-in `groq.py`, and safe `json_recovery.py` (fences, trailing commas, outer bracket extraction).
- `backend/services/`: deterministic `verification.py` (Truth Gate with Hinglish/ISO-date support) and `conflicts.py` (polarity, budget, deadline, platform exclusivity, and owner mismatches).
- `backend/api/`: standardized `errors.py` and `routes.py` (`/api/health`, `/api/metrics`, `/api/analyse`).

## Reviewing scope

Input → local rules or masked FastAPI request → evidence verification → reviewer approval → clarification preview → Scope Review → Final Brief.

The browser keeps review state in memory. Review.tsx handles search, sorting and source links. ScopeViews.tsx renders the review and output screens. scope.ts calculates a weighted average of verified fractions over represented groups only. Objective and functionality each weigh 20, commercial timing and acceptance each weigh 15, ownership, exclusions and conflicts each weigh 10. A finding can contribute to several groups. Missing evidence can make this heuristic optimistic. Blockers are displayed separately.

Reply proposals use sentence and keyword matches. Conflicts require manual handling. Preview each link before approval. Exported edits are human-authored and need an independent read. Python handles fenced JSON, candidate validation, repeated spans, amounts such as 50k, relative dates and restrictive wording. Live Render extraction is verified on `6d3c42ec` using `gemini-3.5-flash-lite` (7 records, 0 rejected on the salon sample).

Render services retaining the previous gemini-3.8-flash default use gemini-3.5-flash-lite for extraction. GET /api/health reports the active model and release. The server uses HTTPX to call Gemini Interactions directly with storage disabled.
