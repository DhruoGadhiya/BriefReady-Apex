# Reliability and comparison review

This branch starts from 6e6e2961. The public site remains on the original build until a separate release. Changes here supersede earlier notes that all three innovations are deferred.

## Try it locally

Run the frontend build and start FastAPI with SERVE_FRONTEND=true as described in the README. Choose Salon and Limited review. Check Clarifications for a separate photograph delivery question. A photo date alone should not answer the launch question. Enter a Razorpay launch request against the original payment exclusion to see the warning. Use the original finding to attach evidence and approve any change.

Open Compare expectations. Choose one of five scenarios, lock a private choice, and copy only the neutral question. Enter the independently received answer. Custom answers need review and undecided answers stay unresolved. The result never changes scope. Choices stay in component memory while navigating. They are discarded on reset, leaving the review for reanalysis or refreshing. Do not show the locked session to the respondent. The workflow relies on honest manual entry and does not authenticate respondents.

## Checks on the local candidate

- 52 backend tests passed. The networked Groq probe was skipped because no key was available. The policy checks simulate provider faults and verify opt-in, eligibility, secondary failure accounting and evidence validation.
- 43 frontend tests passed. Browser tests covered nine scenarios against the built site plus two local-only mocked scenarios. The workspace, requirements, scope, final brief, clarifications and comparison screens had no page-width overflow at 360, 390, 768 and 1280 CSS pixels. Automated accessibility scans on sampled states do not establish full WCAG compliance. Manually check screen readers, browser zoom, colour modes and real devices before making such a claim.
- Count and conflict matching uses English rules for specified units, roles, phases and actions. It can miss paraphrases or incorrectly match distinct objects. Review quantities, conditions and owner assignments. Payment change detection is a warning for common provider names. Dependency links and readiness are planning aids.
- Check the masked preview before any provider call. Automatic matching can miss names, free-form addresses and secrets. Use local review for confidential material. Project snapshots and exports may contain restored values.

## Operational evidence still needed

In a private local environment with GROQ_API_KEY configured, set RUN_GROQ_PROBE=1 and run python -m pytest backend/test_release.py -k real_secondary. This sends one fictional sample to Groq with a simulated primary timeout. It does not alter production or prove a natural outage occurred. Never commit provider credentials. Compare the aggregate fallback attempts, successes and failures after release. A successful response measures usable evidence, not human-rated accuracy.

Run python eval/reliability.py for one read-only production sample. Retain timestamped samples in an authorised external monitoring system. Track timeouts, restarts and release changes separately. Process counters reset on restart, and p95 covers only the last 200 successful samples at most. Do not infer availability from one observation. See eval/README.md for consent, paired testing and the separate two-reviewer evaluation. No human outcomes have been supplied.
