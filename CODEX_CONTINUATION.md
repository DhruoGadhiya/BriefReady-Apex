## Render update (supersedes earlier deployment status)

[Live AI application](https://briefready-apex.onrender.com/) returned HTTP 200 with six records for the salon sample using gemini-3.5-flash-lite on cc0e2f5. The previous model returned 503 and timed out. Keep Pages as the browser backup. Drive and presentation updates remain separate.

# Resume BriefReady Apex

Public [repo](https://github.com/DhruoGadhiya/BriefReady-Apex) on main. Baseline e2ac213, checkpoint/round2-e2ac213. Use git log -1 and git status -sb for current state. [Pages backup](https://dhruogadhiya.github.io/BriefReady-Apex/) previously verified signed out for local and manual review, masking preview, approval, replies, copying and responsive navigation. FastAPI and Gemini SDK have local mocked tests only. No hosted API, live extraction or shared PDF confirmed.

React, Vite, TypeScript and Tailwind manage browser state, masking, questions and output. Python FastAPI, Pydantic and google-genai handle extraction and exact evidence. Local state disappears on refresh. English rules and manual edits need review. Preserve Round 3 Interactive Outcome Previews, Independent Expectation Comparison and Promise Checker.

Start with MANUAL_DEPLOYMENT_GUIDE.md. Connect Render to only this GitHub repo, use the free Blueprint, configure Gemini privately, verify a real response, then test the anonymous UI. Confirm actual contributions and Drive access. Use README.md commands to start both apps. Run .venv/Scripts/python.exe -m pytest backend -q then in frontend run npm ci, npm run check, npm run lint, npm test, npm run build and npm run e2e. Inspect git diff --stat e2ac213 HEAD for all changed files. Update the deck, testing notes and form with verified facts only.

Continuation prompt: Continue from main in BriefReady-Apex. Read this file and the deployment guide. Preserve the Pages backup and existing work. Verify the free Render service and one real Gemini analysis before any optional UI work. Use no paid services, never print credentials, preserve the three Round 3 commitments and leave submission to Team Apex.

## Release checkpoint

Implementation 4cec7b4, Pages cf6fb2c. See docs/production-verification.md and docs/screens. The updated salon and conflict checks passed on Pages. Local tests passed 15 Python and 18 Vitest cases. Run node frontend/scripts/round2.cjs from root against the combined server on port 8012 or supply the URL. The local output/BriefReady_Apex_Round2_Final.pptx and matching PDF contain 12 slides with draft labels pending account checks. Run docs/export.ps1 after editing the local PPTX in PowerPoint. Keep deliverables out of Git. Do not claim a live model, human feedback or team contributions without evidence. Optional project history, import, keyboard palette and additional browser coverage can wait.
