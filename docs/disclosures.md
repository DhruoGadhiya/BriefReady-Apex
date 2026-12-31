# Attribution

OpenAI Codex generated substantial implementation, tests, release tooling, evaluation cases, documentation and the presentation. The original plan and design direction came from Team Apex. Git records the configured account, not independent evidence of each person’s work. No feedback or team implementation credit was inferred. The team must select its own source licence.

The repository uses the following direct software. Consult frontend/package-lock.json and backend/requirements.txt for pins and transitive components.

- React, React DOM, Vite, Vite React plugin, Tailwind CSS, Radix Tabs, Zod, Vitest, ESLint and Prettier use MIT licences. TypeScript and Playwright use Apache-2.0. axe-core uses MPL-2.0 and its Playwright adapter uses MPL-2.0. Lucide React uses ISC with MIT attribution for Feather derivatives. Source Sans 3 uses SIL OFL 1.1 and ships locally via Fontsource.
- FastAPI, Pydantic, pytest and Ruff use MIT. Uvicorn and HTTPX use BSD-3-Clause. python-dotenv uses BSD-3-Clause. Google Gen AI Python SDK (`google-genai`) remains pinned unused in `backend/requirements.txt` (Apache-2.0); `backend/main.py` calls the Gemini Interactions REST API directly via `httpx`. Gemini is an external service subject to Google terms. No model weights or training dataset ship in the application.
- GitHub hosts code and static files. Render and Vercel configurations target optional hosting. The presentation uses the supplied Team Apex reference and real browser captures. No competitor templates, code, assets or prefilled results ship with this application. See design-references.md.
- The evaluation fixtures are synthetic. The held-out inputs were written separately after freezing application rules. Human reconciliation remains outstanding.
