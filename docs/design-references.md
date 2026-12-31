# Design references

The Round 1 deck’s sixth slide supplied the three working areas, navy headers, amber ambiguity cue and BR identity. To keep actions beside their evidence the desktop review scrolls by pane. The tablet keeps the source beside the work and phones switch views. Green checks, amber questions and red dashed borders give status both text and shape. No readiness score or mismatch banner.

## What we checked

Read all twelve pinned paths below as raw source or README at the stated revisions. Both [first demo](https://briefready303.vercel.app) and [inspector demo](https://briefready-beta-seven.vercel.app) returned HTTP 200 and document titles with scripts disabled. We examined the committed [light workspace](https://github.com/sarthidarji128/BriefReady/blob/643e5ebb4ae8300e1e57ddd91a80fa92efdec5cc/docs/workspace-light.jpg) and [evidence inspector](https://github.com/Prajwal-Chandak/Codeastra/blob/8517857ba062b087255f65af8bb183fe8a31b790/reports/assets/03_evidence_inspector.png) in a browser. No competitor application code ran. The supplied scores reflect the prompt author’s judgement. Licence notes for the pinned entries come from the supplied inventory. No third-party implementation, screenshots, branding or UI copy were included.

| Reference | Supplied score | Licence reported | Decision |
|---|---:|---|---|
| sarthidarji128/BriefReady |81| MIT | Best visual reference. Clear side-by-side reading and boundary splits. Drop warm backgrounds, dial, glass and orange accent. |
| Siddu3457/BriefReady |72| Unconfirmed | Best workflow reference. Preview before sending and accept a reply. Leave account management out. |
| bapanapallijoshitha/brief-read |69| Unconfirmed | Best interaction reference. Keyboard tabs, undo and navigation both ways. Preserve overlaps and split source files by role. |
| sanjaydhurshon-png/BriefReady |65| Unconfirmed | Review-first document styling. Avoid authentication and modal-heavy navigation. |
| Prajwal-Chandak/Codeastra |65| Unconfirmed | Arrow navigation with explicit evidence. Avoid its inspector density and percentages. |
| aditya-elite/BreifReady |64| Unconfirmed | Python code points must become browser offsets. Keep source unchanged. |
| recogito/text-annotator-js |58| BSD-3-Clause | Dedicated selection mode. Use a native textarea for keyboard selection. |
| hypothesis/client |56| BSD-2-Clause | Adjacent context distinguishes repeated phrases. Fuzzy matches cannot prove a quote. |
| google/langextract |50| Apache-2.0 | Best verification reference. Represent alignment failures and nested evidence explicitly. No notebook visualiser dependency. |

The original review weighted fit, interface, visual quality, accessibility, feasibility and maintenance at 30, 25, 15, 10, 10 and 10 points. The first workspace uses a warm #f5f4f0 canvas and #f0552f accent. The inspector uses dark surfaces and tight rows. Our self-hosted Source Sans 3 and 16 px gutters preserve reading room, with #1B365D headers and #F5CC66 ambiguity highlights drawn from Team Apex’s reference.

## Additional reading

- [Doorstop](https://github.com/doorstop-dev/doorstop) (LGPL) links requirements. We kept traceability but avoided a document tree.
- [doccano](https://github.com/doccano/doccano) (MIT) separates annotation from analysis. We use explicit evidence selection without requiring a labelling project.
- [OpenProject](https://github.com/opf/openproject) (GPLv3) illustrates scope and ownership tracking. The workspace stops at handoff.
- [Tiptap Editor](https://github.com/ueberdosis/tiptap/blob/main/packages/core/src/Editor.ts) (MIT core) separates selection updates and transactions. The first guessed organisation path returned 404. The corrected upstream source was readable. Native selection is enough here.
- [Material UI Tabs](https://github.com/mui/material-ui/blob/master/packages/mui-material/src/Tabs/Tabs.js) (MIT) handles scrolling and focus. We used Radix primitives with two or three visible tabs.

## Pinned files read
- https://github.com/sarthidarji128/BriefReady/blob/643e5ebb4ae8300e1e57ddd91a80fa92efdec5cc/src/components/SourcePane.tsx#L22
- https://github.com/sarthidarji128/BriefReady/blob/643e5ebb4ae8300e1e57ddd91a80fa92efdec5cc/src/lib/engine/verify.ts#L75
- https://github.com/sarthidarji128/BriefReady/blob/643e5ebb4ae8300e1e57ddd91a80fa92efdec5cc/src/app/globals.css
- https://github.com/bapanapallijoshitha/brief-read/blob/2ebaa5e1c4341ca9d0dcb781fe965d53a5510889/frontend/src/App.tsx#L1323
- https://github.com/bapanapallijoshitha/brief-read/blob/2ebaa5e1c4341ca9d0dcb781fe965d53a5510889/frontend/src/components/HighlightedText.tsx#L106
- https://github.com/bapanapallijoshitha/brief-read/blob/2ebaa5e1c4341ca9d0dcb781fe965d53a5510889/frontend/src/components/ui/index.tsx#L155
- https://github.com/Prajwal-Chandak/Codeastra/blob/8517857ba062b087255f65af8bb183fe8a31b790/src/components/EvidenceTab.tsx#L113
- https://github.com/google/langextract/blob/2f0cef65f063c7062fa1395ecd1176af298a6f7a/langextract/visualization.py#L239
- https://github.com/hypothesis/client/blob/1c9d82c8beed244d42cb2f685ae17fdf4824ad70/src/annotator/anchoring/match-quote.ts#L81
- https://github.com/recogito/text-annotator-js/blob/ce4535d20aa840a35d6827752d5a3f5cd7319924/packages/text-annotator/src/selection-handler.ts#L431
- https://github.com/aditya-elite/BreifReady/blob/9c97f4c1606dbd09cbb00c39c5b6bd66e73fcaaf/backend/app/services/verifier.py
- https://github.com/Siddu3457/BriefReady/tree/3ecb0aa70631e77c06d0213b4dbad080e4c14918
- https://github.com/sanjaydhurshon-png/BriefReady
