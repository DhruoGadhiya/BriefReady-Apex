# Resume BriefReady Apex

Public [repo](https://github.com/DhruoGadhiya/BriefReady-Apex) on `main`. Use `git log -1` and `git status -sb` for current state.

## Verified deployment status

- **Live AI app (Render free tier)**: https://briefready-apex.onrender.com/ — `GET /api/health` returned HTTP 200 (`version: "2.0"`, `model: "gemini-3.5-flash-lite"`, `release: "6d3c42ec"`, `model_configured: true`). `POST /api/analyse` on the salon sample returned HTTP 200 (`mode: "ai"`, `completeness: "complete"`, `rejected_count: 0`, 7 verified records).
- **Browser-only backup (GitHub Pages)**: https://dhruogadhiya.github.io/BriefReady-Apex/ (`cf6fb2c`, HTTP 200).
- **Local checks (latest pass)**: 29 passed (`pytest backend -q`), `tsc --noEmit` passed, `eslint src tests` passed, 33 passed (`vitest run src`), `vite build` passed (`134.70 kB` gzipped JS). Local Edge Playwright checks (`round2.cjs` + new-feature walkthrough) passed. `ruff` is not installed in this local environment.
- **Features added since `f27cf5c`**: opt-in local saved projects (`ProjectsDialog` with Save/Open/Rename/Duplicate/Delete/Export/validated JSON Import), Undo + Redo (`Ctrl+Shift+Z` / `Ctrl+Y`), `Ctrl/Cmd+K` Command Palette, Help & Privacy dialog, keyboard/pointer drag-to-resize desktop splitter, `Next actions` Inspector card, stable sequential `REQ-001` IDs, secondary subtype tags, `Needs review` pill, ambiguity reason explanations, `Dependencies and blockers` register, bounded transient `502`/`503`/transport retry, and opt-in Groq secondary fallback (`GROQ_API_KEY`, disabled by default).

## Architecture and reserved Round 3 work

React 19, Vite 8, TypeScript 6 and Tailwind CSS 4 manage browser state, privacy masking, coverage checks, question ranking, Scope Review and exports. Python FastAPI, Pydantic and HTTPX call the Gemini Interactions API (`gemini-3.5-flash-lite`, `store: false`) once per audit and verify exact quotes/offsets in `backend/gate.py`. Local state resets on refresh. Preserve Round 3: **Interactive Outcome Previews**, **Independent Expectation Comparison**, and **Promise Checker**.

## Remaining manual / external actions

1. **Google Drive PDF link**: `output/BriefReady_Apex_Round2_Final.pptx` and `.pdf` are gitignored and not present in this checkout. Update the local presentation on the machine holding `output/`, run `docs/export.ps1`, upload the PDF to Google Drive with **Anyone with the link → Viewer**, test incognito, and update `ROUND2_SUBMISSION.md` and `docs/round2-form.md`.
2. **Human evaluation & team details**: Record real human labels (`eval/labels.csv`), feedback (`eval/feedback.csv`) and confirm individual team contributions before submitting.
3. **Interactive live-browser QA**: Run `node frontend/scripts/round2.cjs https://briefready-apex.onrender.com/ prod` (or check in incognito) after pushing any frontend/backend changes and confirming Render redeploys.
4. **Hackathon form**: Leave final submission to Team Apex.

Note: Never print or commit credentials, use no paid services, and keep `gh-pages` as the browser-only backup.
