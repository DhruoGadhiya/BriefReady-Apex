# Deployment and anonymous verification

GitHub Pages uses the gh-pages branch root with a static build. Run npm ci then set VITE_STATIC=true for npm run build in frontend. Publish only the dist contents and an empty .nojekyll to that branch. Check the built URL in a signed-out browser. The site does not send requests for AI or server health in this configuration.

## Full service

1. Sign in to [Render](https://dashboard.render.com/). Select New, Blueprint and the BriefReady-Apex repo. Review render.yaml. Use only the Free web service. The supplied build installs pinned Python packages and builds the frontend. SERVE_FRONTEND mounts dist after the API routes. RENDER_EXTERNAL_URL adds the service’s own exact origin.
2. Confirm the Google project has free quota and billing disabled before using a key. Put GEMINI_API_KEY in the service’s Environment secrets. Set GEMINI_MODEL to gemini-3.5-flash-lite. Never expose it as a VITE variable. For local use put the key only in backend/.env. Confirm the API user is 18 or older.
3. Check /api/health for model_configured true. Check the proxy appends client IPs before relying on TRUSTED_PROXY_HOPS=1. Use zero without a trusted ingress. See [Render free limits](https://render.com/docs/free) for the 15 minute idle threshold and roughly one minute restart time.
4. For a separate [Vercel frontend](https://vercel.com/docs/frameworks/frontend/vite) import the same repo, choose frontend as root, Vite as framework and dist as output. Set VITE_API_URL to the HTTPS Render origin, omit VITE_STATIC and add the exact Vercel origin to Render ALLOWED_ORIGINS. Redeploy both. Do not enable authentication. The single Render service is sufficient on its own.
5. From an anonymous browser verify a new request, AI response and quote positions, manual selection, correction, copying and reset. Verify on mobile. Repeat after a natural idle period. Retry only by explicit user action. Check the browser console and network. A model_configured flag alone does not verify extraction.
6. Check the public repository, update the presentation with verified links, export it, upload only the PDF to Drive and select Anyone with the link, Viewer. Verify in a fresh signed-out context. Put the verified link in both submission files. Leave form submission to Team Apex.

Troubleshooting: missing configuration returns 503. Wrong origins produce 403 or a browser CORS error. Service quota or local rate limits produce 429. Wait before retrying. For a cold start use manual review while the server wakes. Do not install a keep-alive job.

Use the [step-by-step deployment guide](../MANUAL_DEPLOYMENT_GUIDE.md) for the current release and [production checks](production-verification.md) for verified coverage.
