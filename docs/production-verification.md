## Render update (supersedes earlier deployment status)

[Live AI application](https://briefready-apex.onrender.com/) returned HTTP 200 with six records for the salon sample using gemini-3.5-flash-lite on cc0e2f5. The previous model returned 503 and timed out. Keep Pages as the browser backup. Drive and presentation updates remain separate.

# Browser release verification

Source 4cec7b4 · Pages cf6fb2c · [public browser edition](https://dhruogadhiya.github.io/BriefReady-Apex/)

An anonymous Playwright Edge session loaded index-BHe-045I.js. The input and review screens passed the document width check at 1920, 1440, 1366, 1280, 1024, 768, 390, 375 and 360 CSS pixels. This checks horizontal overflow only. It does not establish accessibility or compatibility across all devices.

The salon sample passed the local rules workflow. Approving verified evidence, selecting online booking and approving the three proposed reply changes moved the score from 39% with one blocker to 61% with none. The resulting brief contained manual approval, ₹30,000, 15 March 2027 and the original launch payment exclusion. The edited clipboard text matched the added ending. Markdown downloaded. After reload, a new inventory dashboard request with opposing login requirements surfaced a conflict question.

Run from the repository root with Edge installed after npm ci in frontend.

    node frontend/scripts/round2.cjs https://dhruogadhiya.github.io/BriefReady-Apex/ prod

[Before](screens/before.png) · [After](screens/after.png) · [Review](screens/workspace.png) · [Reply](screens/reply.png) · [Scope](screens/scope.png) · [Mobile](screens/mobile.png)

No Render service, real model response, hosted API latency, Drive viewer link or independent accuracy study was verified. See the [release guide](../MANUAL_DEPLOYMENT_GUIDE.md) for remaining checks.
