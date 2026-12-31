## Render update (supersedes earlier deployment status)

[Live AI application](https://briefready-apex.onrender.com/) verified on `6d3c42ec`: `GET /api/health` returned HTTP 200 (`model: "gemini-3.5-flash-lite"`, `model_configured: true`), and `POST /api/analyse` on the salon sample returned HTTP 200 (`mode: "ai"`, `completeness: "complete"`, `rejected_count: 0`) with seven exact-quoted records (`modern` unclear, `one-page website` confirmed, `online booking` confirmed, `ASAP` unclear, `I'll send the photos.` confirmed client, `No online payments at launch.` confirmed exclude `at launch`, `Maybe add reminders later.` unclear `later`). On the earlier `cc0e2f5` release it returned six records. Keep [Pages](https://dhruogadhiya.github.io/BriefReady-Apex/) as the browser-only backup. Drive upload, local PowerPoint export and independent human-labelled accuracy studies remain pending.

# Browser release verification

Source 4cec7b4 · Pages cf6fb2c · [public browser edition](https://dhruogadhiya.github.io/BriefReady-Apex/)

An anonymous Playwright Edge session loaded index-BHe-045I.js. The input and review screens passed the document width check at 1920, 1440, 1366, 1280, 1024, 768, 390, 375 and 360 CSS pixels. This checks horizontal overflow only. It does not establish accessibility or compatibility across all devices.

The salon sample passed the local rules workflow. Approving verified evidence, selecting online booking and approving the three proposed reply changes moved the score from 39% with one blocker to 61% with none. The resulting brief contained manual approval, ₹30,000, 15 March 2027 and the original launch payment exclusion. The edited clipboard text matched the added ending. Markdown downloaded. After reload, a new inventory dashboard request with opposing login requirements surfaced a conflict question.

Run from the repository root with Edge installed after npm ci in frontend.

    node frontend/scripts/round2.cjs https://dhruogadhiya.github.io/BriefReady-Apex/ prod

[Before](screens/before.png) · [After](screens/after.png) · [Review](screens/workspace.png) · [Reply](screens/reply.png) · [Scope](screens/scope.png) · [Mobile](screens/mobile.png)

Prior baseline note: the screenshots and Edge walkthrough above captured the browser-only GitHub Pages edition (`cf6fb2c`). Independent human accuracy studies, Google Drive viewer link and local PowerPoint updates remain open. See the [release guide](../MANUAL_DEPLOYMENT_GUIDE.md) and [testing notes](testing.md).
