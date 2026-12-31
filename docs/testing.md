# Test evidence and production verification

Local Windows run, Python 3.14.3 and Node 24.21.0. The browser was Playwright Chromium. Microsoft Edge also ran a separate 390 px check against the public build. No Safari, Firefox or real handset results.

| Command | Observed result |
|---|---|
| python -m pytest backend -q | 14 passed. Includes mocked extraction, Unicode spans, exclusions, contradictions, conditionals, HTTP errors and limits. |
| ruff check backend | Passed after fixes. |
| npm run check and npm run lint | Passed. |
| npm test | 16 passed in 4 files. Shared contract, masking, overlapping marks, contrast, domain cases, reply handling and priority. |
| npm run build | TypeScript and production Vite bundle passed. |
| npm run e2e | All 10 scenarios passed across runs. Nine passed together. The keyboard test initially selected no text with Ctrl+Shift+End. The corrected Ctrl+A test passed separately, including blocked clipboard fallback and undo. Earlier setup timeouts also passed on rerun. |

Inspected input and review captures at 1440, 1280, 1024, 768 and 390 CSS pixels. Checked overflow, keyboard movement, selection and clipboard. Removed a tab colour transition that made the active tab ambiguous in captures. Axe reported no WCAG A/AA violations for the tested input and review states. This does not certify accessibility.

## Signed-out verification

Eight applicable public browser tests passed across runs. Seven passed together and the corrected keyboard selection case passed separately. The two API interception scenarios were deliberately skipped on the static site. The public suite covered responsive widths, axe, reply approval, scope changes, contradiction ranking, reset, validation, manual workflow and edited copy. The local health endpoint returned model_configured false and the unconfigured analysis route returned a structured not_configured error.

The GitHub repository metadata returned public and anonymous access to the actual verification source succeeded. A clean browser used the deployed GitHub Pages website with an unfamiliar lighthouse museum brief, selected local rules, approved findings, edited the first deliverable, verified Copy all, followed the source link, reordered questions and checked the client message clipboard. No page errors or failed requests occurred in that scenario.

The Gemini client is implemented. No key was available. Provider calls and error responses in the tests were mocked. No production FastAPI origin, cloud health URL, cold-start evidence, live model output, genuine feedback or anonymous Drive PDF link is available. See [release checks](release-checks.md) for the remaining checks.

Microsoft Edge verified the login conflict was P0, the mobile checklist and question clipboards, refresh, and manual review with Ctrl+A followed by Tab and Enter. The selected range was 0 through 12 for the full test phrase. No page errors or failed requests occurred. A prior Ctrl+Shift+End attempt in headless Chromium left an empty selection. Use Ctrl+A for the whole phrase. Arrow-key selection can vary by browser.

The editable presentation and PDF each have 12 pages. Desktop PowerPoint exported the PDF. Both web and repository destinations survived in its link annotations. Draft status remains until the missing release details are verified.

## Local release checklist

- Verify optional AI extraction with one fictional request on an eligible free account.
- Recheck masked payload, restored quotations, conflict handling, clipboard and mobile on the hosted API path.
- Verify a second request after idle sleep.
- Confirm actual individual work, the official development window, the team licence and any Round 1 improvement commitments before submission.
- Edit the local PowerPoint with confirmed links, then run `./docs/export.ps1` in PowerShell from the repository root with desktop PowerPoint installed and the deck in output. The editable source and export stay out of public Git. Verify the Drive link before removing draft labels.

## Updated release (verified 1 January 2027)

| Check | Observed result |
|---|---|
| `pytest backend -q` (Python 3.12) | 34 passed (Truth Gate, mocked provider transport, single transient `503` retry, opt-in Groq fallback gating, JSON recovery, semantic conflicts for platform/deadline/budget, Hinglish/ISO dates, privacy-safe structured logging, `/api/metrics`, 7k-char stress test, contract check). |
| `npm run check` (`tsc --noEmit`) | Passed. |
| `npm run lint` (`eslint src tests`) | Passed. |
| `npm test` (`vitest run src`) | 7 test files, 35 passed (17 extended categories, 7 unified states, Hinglish, multi-currency, ISO dates, 8k-char stress test, stable `REQ-001` IDs, local project CRUD/import validation, ambiguity hints, dependencies). |
| `npm run build` | TypeScript and Vite production build passed (`135.97 kB` gzipped JS, `8.93 kB` gzipped CSS). |
| `node frontend/scripts/round2.cjs http://127.0.0.1:8099/ mod` (Edge) | Passed (`39% · 1 blocker` → `61% · 0 blockers`, zero overflow across 1920→360 px, Markdown download, clipboard, conflict check). |
| Inline Playwright modular check on `127.0.0.1:8099` (Edge) | Passed (`/api/metrics`, ambiguity counter pill, `state:excluded` filter, GitHub-style `Before and after` diff list, `Settings` modal, zero page errors). |
| Live Render (re-verify after push) | Previously verified `200 OK` on `81f7e81d` (`gemini-3.5-flash-lite`, `model_configured: true`, security headers). |
| `HEAD https://dhruogadhiya.github.io/BriefReady-Apex/` | HTTP 200 (browser-only backup). |

Note: `ruff` was not installed in this local environment, and Chrome remote debugging was unavailable for interactive live-site Playwright QA in this pass. Live AI API verification is reported separately from mocked and deterministic unit tests. Earlier baseline sections above record prior local runs on earlier commits (`e2ac213`, `4cec7b4`).
