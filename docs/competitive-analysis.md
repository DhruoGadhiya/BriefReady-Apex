# Design and engineering audit

We inspected source and public entry screens. No competing project was run locally or copied. An absent license in an inspection is not permission to reuse code. Public availability is a snapshot, not a reliability ranking.

| Project and paths reviewed | Observation | Independent decision for Apex |
|---|---|---|
| [Codeastra](https://github.com/Prajwal-Chandak/Codeastra) · App, CommandPalette, EvidenceTab, clarification tree | Dense inspector and quick navigation. [Demo](https://briefready-beta-seven.vercel.app) loaded and accepted synthetic text. No license identified. | Keep visible tabs, evidence filters and a collapsible source. Defer the shortcut palette. |
| [brief-read](https://github.com/bapanapallijoshitha/brief-read) · main.py, llm_adapter, quote_verifier.py, WorkspacePanels, ProjectDashboard, storage, render.yaml | Separated provider, verification and project state. [Demo](https://briefready-jmpz.onrender.com) returned 503 during inspection. No license identified. | Keep the local workflow available during server outages. Use in-memory projects and explicit export. |
| [BriefReady](https://github.com/Pranavms09/BriefReady) · backend/src/ai.js, checks.js, index.js, db.js, auth.js | The inspected lookup could pick the first occurrence. [Demo](https://briefready.pranavms4848.workers.dev) exposed examples and sign-in. No license identified. | Require context for repeated evidence. Keep evaluation anonymous. |
| [LangExtract](https://github.com/google/langextract) · extraction.py, resolver.py and examples | Apache 2.0. Grounding and alignment provide useful precedents. | Retain exact matching for short briefs. No measured gain justifies another extraction dependency yet. |
| [Label Studio](https://github.com/HumanSignal/label-studio) · RichTextRegion.js and TextRegion.js | Apache 2.0. Distinct text regions support separate annotation interactions. | Give evidence and ambiguous spans separate display controls and keep links to original positions. |

## Baseline and priorities

At e2ac213 the public site could review and copy requirements. P0 remains a real model round trip on a hosted service. P1 was the effort of attaching each reply separately and checking exclusions after edits. The new reply preview and Scope Review address that. P2 was locating individual decisions on small screens. Search, filters and tabs shorten that path. P3 includes optional local project import and keyboard shortcuts. The review did not measure competitor accuracy or compare latency.
