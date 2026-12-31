# BriefReady — Same Page

[Open the AI app](https://briefready-apex.onrender.com/) · [Browser-only backup](https://dhruogadhiya.github.io/BriefReady-Apex/) · [Source](https://github.com/DhruoGadhiya/BriefReady-Apex)

Freelancers can paste a project request, inspect the wording behind each requirement, approve scope and copy a brief, checklist or clarification message. No account is required. The [Render edition](https://briefready-apex.onrender.com/) serves **Gemini AI extraction (`gemini-3.5-flash-lite`)**, **local rules** and **manual review**. The [GitHub Pages backup](https://dhruogadhiya.github.io/BriefReady-Apex/) runs local rules and manual review in the browser only.

Try the salon example. Approve verified items, open Clarifications and paste the [sample reply](docs/judge-demo.md). Inspect all three suggestions before approving. Check Scope Review, then copy or download your Final Brief before refreshing.

[Render setup](#render-setup) · [Test evidence](docs/production-verification.md) · [Research](docs/competitive-analysis.md) · [Round 1 comparison](docs/round1-comparison.md) · [Submission answers](ROUND2_SUBMISSION.md)

![Evidence, approved findings and draft output in the public workspace](docs/screens/workspace.png)

## Run locally

Use Python 3.14 and Node 24 with npm. Run these from the repository root in two terminals. A key is optional. For AI, copy backend/.env.example to backend/.env and set GEMINI_API_KEY locally using an eligible free-tier project. Do not put secrets in frontend variables. Keep confidential requests in manual mode.

### Windows PowerShell

```powershell
python -m venv .venv
.venv\Scripts\python.exe -m pip install -r backend/requirements.txt
.venv\Scripts\python.exe -m uvicorn main:app --app-dir backend --no-access-log --port 8000
```

```powershell
Set-Location frontend
npm.cmd ci
npm.cmd run dev -- --host 127.0.0.1
```

### Linux

```sh
python3 -m venv .venv
.venv/bin/python -m pip install -r backend/requirements.txt
.venv/bin/python -m uvicorn main:app --app-dir backend --no-access-log --port 8000
# Second terminal
cd frontend
npm ci
npm run dev -- --host 127.0.0.1
```

Open [the workspace](http://127.0.0.1:5173/) and [API health](http://127.0.0.1:8000/api/health). Vite proxies /api to port 8000. If the server is missing, use local rules or manual review. If masking misses a value, highlight the phrase and choose Mask selection. If the browser refuses clipboard access, copy from the selected text dialog.

## Render setup

Use [render.yaml](render.yaml) to build the frontend and serve it with FastAPI. Set `GEMINI_API_KEY` in the Render environment. For opt-in failover, add `GROQ_API_KEY` there as well. Keep both keys out of Git and browser variables. Use `SERVE_FRONTEND=true` for a combined build.

After a deployment, compare the release in [API health](https://briefready-apex.onrender.com/api/health) with the GitHub commit. Run a fictional sample through Analyse and check its evidence. The health endpoint reports configuration, so it cannot establish provider availability on its own.

## Checks

Run `.venv\Scripts\python.exe -m pytest backend -q` and `.venv\Scripts\ruff.exe check backend` from the root. On Linux substitute .venv/bin/python and .venv/bin/ruff. In frontend run `npm run check`, `npm run lint`, `npm test`, `npm run build`, `npx playwright install chromium` and `npm run e2e`. On Windows use npm.cmd and npx.cmd if PowerShell blocks scripts. Set SITE to the complete deployed URL with a trailing slash for the anonymous browser suite.

## Engineering and release notes

- [Architecture, API and privacy](docs/architecture.md) and [shared example](contracts/audit.json)
- [Test and production evidence](docs/testing.md) and [evaluation kit](eval/README.md)
- [Round 1 traceability](docs/traceability.md) and [design research](docs/design-references.md)
- [Judge walkthrough](docs/judge-demo.md) and [submission draft and roadmap](ROUND2_SUBMISSION.md)
- [Third-party and AI disclosures](docs/disclosures.md)

The team has not selected a project licence. No licence grant is implied for original code.


See [release candidate checks](docs/release-checks.md) for the comparison workflow, verification boundaries and human study protocol.
