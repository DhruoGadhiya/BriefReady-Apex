# Round 1 comparison

| Planned behaviour | Round 2 evidence | Change and reason | Known failure mode |
|---|---|---|---|
| Paste a request, see source highlights | Input.tsx, Review.tsx, privacy.ts and workspace browser test | Native phrase selection and overlap chooser preserve exact text | Wrong or ambiguous offsets require correction |
| Review eight categories in three states | schema.ts, gate.py, analysis.ts, test_gate.py | Separate polarity and owner retain exclusions | Complex sentences can confuse English rules |
| Extract and verify | main.py and gate.py, pytest + live Render salon call | Require extractive statements and reject malformed records independently | Quota/availability depends on Gemini free tier |
| Mask before sending | privacy.test.ts | Per-occurrence offset maps handle changing lengths and Unicode | Names need manual masking |
| Resolve conflicts and missing decisions | analysis.test.ts, reply browser test | Explicit selected answers preserve unrelated questions | Semantic contradictions can escape detection |
| Hand off an editable brief, checklist and questions | Outputs.tsx, manual.spec.ts | Approval gate and line overrides protect edits | Manual text may still introduce errors |
| Run without AI | manual.spec.ts | Local rules added as a separate opt-in mode | Limited vocabulary |
| Release and collect feedback | testing.md, [release checks](release-checks.md), eval/ | Separate browser-only release and full service config | Hosted API and user study depend on external access |
| Check edits before copying | Deferred | Round 3 Promise Checker | No automatic checking in Round 2 |
| Slide 6 mismatch banner | Omitted | Independent comparison belongs to Round 3 | No independent expectations recorded |

Initial commit 59ff979, 2026-12-31 18:34:33 +05:30. This repository was empty. The supplied materials did not give start and end times for the official build window. Compare against organiser records before submitting. No history was backdated.

Round 1 targets of 95% supported claims, 90% coverage and zero unsupported quotes remain unevaluated. Detecting four of five mismatches and accelerating replies by 25% require a future study. No individual teammate implementation claims are inferred from assigned roles or from the configured Git identity. Codex generated substantial code, tests and documentation.
