# BriefReady Apex • publish the full application

[Current browser-only backup](https://dhruogadhiya.github.io/BriefReady-Apex/) · [Public source](https://github.com/DhruoGadhiya/BriefReady-Apex)

## Choose one deployment

**A. Recommended** The browser opens Render → FastAPI serves frontend/dist and /api → Gemini checks masked input through the server. One address, no frontend URL variable and no separate frontend account. The whole site can sleep. Bookmark Pages for an offline-service fallback.

**B. Optional** Browser → Vercel serves the React build → HTTPS requests go to Render /api → Gemini. Vercel can load while the backend wakes. This requires configuring two origins.

An origin is scheme plus host and optional port. An endpoint is one path such as /api/health. CORS lets browsers read responses from another origin. Copy the actual HTTPS origins shown by your hosts, with no trailing slash, path or spaces. R below means the Render origin you obtain, V the Vercel production origin. Neither is a literal address.

## 1. Prepare Google access privately

1. As an eligible adult open [Google AI Studio](https://aistudio.google.com/), sign in with Google and review [terms](https://aistudio.google.com/docs/terms). Use fictional text. Google may review unpaid traffic. Never send confidential requests.
2. Open Dashboard → Projects. Choose a dedicated free project or use Create project in the key dialog. To use an existing Cloud project choose Import projects, find it by name and import it. Do not link billing. Confirm the intended account and project.
3. Check Dashboard → Usage / Rate limits for quota on **gemini-3.5-flash-lite**. Check [model and pricing](https://aistudio.google.com/docs/models/gemini-3.5-flash-lite) and [limits](https://aistudio.google.com/docs/rate-limits). Check requests and tokens per minute and daily limits for this project. Availability varies. If verification is required follow Google's free verification process. If a paid tier is required stop and use local review.
4. Open [API keys](https://aistudio.google.com/api-keys), choose Create API key, select the project and create. Copy once directly into the Render secret field in step 2. Never put it in chat, Git, screenshots or Vercel. See [official instructions](https://aistudio.google.com/docs/api-key). Rotate any exposed key in AI Studio and update Render.
5. Keep the model ID unchanged unless Google removes access. If changing it, verify a Flash model with free quota, Interactions API and [structured JSON](https://aistudio.google.com/docs/structured-output), update GEMINI_MODEL on Render, save and redeploy. One successful analysis is the compatibility check.

## 2. Deploy with the Blueprint

1. Open [Render](https://dashboard.render.com/), sign in or create a free account. Choose the intended personal workspace. Choose **New + → Blueprint**. Select GitHub. If asked to install or configure Render on GitHub, choose Only select repositories and grant access to **DhruoGadhiya/BriefReady-Apex** only. Return to Render and refresh the list.
2. Connect that repository. Use branch **main**, blueprint path **render.yaml** at repository root, name **briefready-apex**. Review [the actual configuration](render.yaml) and [Render's reference](https://render.com/docs/blueprint-spec). Confirm one Free Python web service, no database and no paid resources. If the plan differs stop.
3. Enter the copied key into GEMINI_API_KEY when prompted. Click Apply or Deploy Blueprint. For an existing service use Environment → Edit, update the variable, then Save and deploy. A sync:false secret must be set on the service after initial creation.
4. Open the service → Events and Logs. Look for dependency installation, a successful Vite build and Uvicorn listening. Wait for Live. Copy the onrender.com address shown at the top as R. Open R/api/health by appending that path to the actual address. Expect status ok and model_configured true. This checks key presence only.
5. Open R in an incognito window. Run the proof in section 5. If you already have this service, update it rather than creating another.

## 3. Manual Render backup and environment reference

Only if the Blueprint did not create a service, choose **New + → Web Service → Git provider**. Connect the same repository and enter the settings below. In Advanced set the health path and environment variables. Click Deploy Web Service, monitor Logs and follow section 2 steps 4–5. See [web services](https://render.com/docs/web-services).

|Setting|Exact value|Reason and check|Required?|
|---|---|---|---|
|Name and branch|briefready-apex, main|Choose a unique suffix if taken. Check the deployed commit.|Yes|
|Region and plan|Singapore if available, Free|Near Pune. Confirm zero charges.|Yes|
|Runtime and root|Python, leave root blank|Both backend and frontend must be visible.|Yes|
|Build command| `pip install -r backend/requirements.txt && cd frontend && npm ci && npm run build` |Installs both lock sets and creates frontend/dist.|Yes|
|Start command| `uvicorn main:app --app-dir backend --host 0.0.0.0 --port $PORT --no-access-log --no-proxy-headers` |Binds the public port without logging request paths. Check startup line.|Yes|
|Health check|/api/health|Returns JSON on a healthy service.|Yes|
|PYTHON_VERSION on Render|3.14.3|Check Python build log.|Pin|
|NODE_VERSION on Render|24.21.0|Check npm build log.|Pin|
|PORT on Render|Host supplied, leave untouched|Uvicorn reads via start command.|Automatic|
|RENDER_EXTERNAL_URL|Host supplied|Server adds exact same origin to CORS. Test POST.|Automatic|
|SERVE_FRONTEND on Render|true|Mounts frontend/dist at /. Open R.|Yes for A|
|GEMINI_API_KEY on Render|Private AI Studio value|Only secret. Test real analysis.|Yes for AI|
|GEMINI_MODEL on Render|gemini-3.5-flash-lite|Check model in response.|Default|
|ALLOWED_ORIGINS on Render|https://dhruogadhiya.github.io|For B append comma then V. Verify POST from browser.|For other origins|
|CLIENT_RPM and GLOBAL_RPM on Render|5 and 24 respectively|Per-process minute caps. Excess yields 429.|Defaults|
|TRUSTED_PROXY_HOPS on Render|1 behind a verified single proxy, 0 directly|Check trusted ingress appends client IP. Never trust arbitrary forwarded headers.|Optional|
|VITE_API_URL in frontend build|Empty for A, R for B|Check Network request host.|B only|
|VITE_STATIC in frontend build|false or unset|true reserved for Pages. Look for Analyse.|Default|

For local settings see [backend example](backend/.env.example) and [frontend example](frontend/.env.example). Copy to .env beside the example only for development. Restart servers after changes. Every variable except GEMINI_API_KEY above is nonsecret. Never prefix a secret with VITE_.

## 4. Vercel only if needed

1. Keep the working Render API. Open [Vercel](https://vercel.com/), sign in or register with GitHub. Choose a free eligible workspace, Add New → Project, Import Git Repository. Limit GitHub access to BriefReady-Apex. Select Import on the correct owner and repository.
2. Use main for production. Select Vite, Root Directory **frontend**, Install **npm ci**, Build **npm run build**, Output **dist**. Choose Node 24.x. Set production VITE_API_URL to the real R, no /api. Remove VITE_STATIC or set false. No Gemini key here.
3. Deploy. Copy the production domain V. On Render → service → Environment add V to ALLOWED_ORIGINS as above. Save and deploy. Rebuild Vercel via Deployments → latest → Redeploy after changing any VITE variable because [Vite embeds it during build](https://vercel.com/docs/frameworks/frontend/vite). Check production access in incognito. Ensure deployment protection does not require a login for this production site. Verify section 5 from V.

## 5. Prove the complete release

Open Ctrl+Shift+N, paste R (or V for B), confirm no login. Press F12 → Network → Fetch/XHR before refreshing. Check GET /api/health is 200 JSON. Paste a new fictional request and inspect the masking preview. Select **Analyse** on the connected build. Inspect POST /api/analyse at R. Payload should contain masked values only. Look for 200, mode ai, expected model, correct records and AI-assisted review. A local label, health alone or an empty result is insufficient. Partial means inspect warnings. Do not send the request again just to check it.

|Try one fictional request at a time|Expected behaviour|
|---|---|
|Build a modern salon website with booking ASAP. No online payments at launch.|Booking needs rules, payments remain excluded.|
|No login required. All visitors must sign in.|Two quotes and P0 conflict.|
|My maximum budget is ₹50,000.|Outgoing budget token, exact restored amount.|
|Design a poster. Maybe add illustrations later.|No promise of illustrations.|
|No checkout unless the client approves.|Unclear condition.|
|Send a draft by 12 May. Launch by 20 May.|Two milestones.|

Click a highlight, inspect its exact wording and return to the source. Edit a finding and ensure its approval resets. Approve verified scope. Attach a client reply to booking, select “Staff approve every booking.” and approve it. Check the remaining questions and readiness breakdown. Copy the brief to a text editor, verify edits and exclusions, download Markdown and use Print → Save as PDF. Test a phone width via Ctrl+Shift+M. Clear and refresh. Repeat in a returning session, then after 15 idle minutes. Allow about a minute for a [free cold start](https://render.com/docs/free). Test manual and limited review separately.

## 6. Troubleshooting

|Symptom and likely cause|Where to correct it and verify|
|---|---|
|Build failed, module missing, Python packages fail|Read first Render build error. Restore blank root, Python pin and build command. Clear build cache and deploy. Check dependency install completes.|
|npm install fails, incorrect Node or missing Vite|Check Node version and frontend/package-lock.json. Use npm ci in frontend with dev dependencies installed. Rebuild until dist/index.html exists.|
|Deployment failed, wrong directory, import error, port timeout|Compare Render settings to section 3 including --app-dir backend, 0.0.0.0 and $PORT. Redeploy and open health.|
|Missing key, false flag, 503|Set GEMINI_API_KEY on Render, save and redeploy. Check health then POST.|
|Invalid key, 401 or 403|Check provider access, project, model eligibility and host protection. Replace invalid server key privately. For Origin not allowed add exact frontend origin. Redeploy changed service then retest POST.|
|Model unavailable, 404|Check model access in AI Studio and verify /api/analyse spelling. Use supported model per section 1 or correct VITE_API_URL and rebuild.|
|400 or 422 validation|Inspect payload for nonempty text, request_id, source_id and integer source_revision. Use current UI and keep under 12,000 characters. Retry without deploy.|
|429|Read response code for app rate limit or Google quota. Wait for reset or use local mode. No redeploy needed.|
|500, 502 or invalid JSON|Check server logs without sharing input. Check key, model and dependency versions. Try one short synthetic request. Redeploy if settings changed.|
|Failed to fetch, CORS, localhost, no backend connection|Check Network host and HTTPS. Remove localhost from production. Match ALLOWED_ORIGINS exactly. Redeploy server and rebuild changed frontend, verify OPTIONS and POST.|
|Blank page or static mode only|Verify correct R or V, frontend/dist, SERVE_FRONTEND=true and no VITE_STATIC=true. Rebuild and hard refresh. Pages intentionally has no hosted AI.|
|Cold start or timeout|Wait for health then retry once. Use manual mode during outage. No redeploy unless logs show a crash.|

## 7. Submit only after verification

Open output/BriefReady_Apex_Round2_Final.pdf locally. Confirm links and draft status against your actual release. Update the editable deck and export again if needed. Open [Drive](https://drive.google.com/) → New → File upload. Select the PDF only. Right-click → Share → General access → Anyone with the link → Viewer → Copy link → Done. If institutional sharing is restricted, use an authorised account. In a fresh incognito window verify all pages open without login, the product actually runs and the GitHub source files open. Update ROUND2_SUBMISSION.md and docs/round2-form.md with those verified URLs and deployed features only. Confirm contributions and rules with Team Apex. Do not submit automatically.
