## Working product link

https://briefready-apex.onrender.com/

Public Render edition with Gemini, local rules and manual review.

## Repository link

https://github.com/DhruoGadhiya/BriefReady-Apex

## Updated PDF link

Pending a verified Google Drive viewer link.

## Completed features (one per line, publicly verified only)

Preview three client answers together and approve their evidence links.
Track blockers and review exclusions in Scope Review.
Edit and download a complete Markdown brief.
Analyse a fresh client request using local rules without logging in.
Select source phrases for manual review without calling a model.
Approve verified requirements before copying the checklist.
Flag opposing sign-in instructions as an unresolved P0 decision.
Review and copy deliverables and questions on a mobile layout.
Clear the active session or refresh to remove the text.
Follow a checklist item back to the client’s exact words.
Edit deliverables and copy the updated handoff.
Reorder questions and copy a client-ready clarification message.

## Technical approach

React 19.3.1 and TypeScript 6.0.3 power the editor. Vite 8.4.6 builds the site with Tailwind CSS 4.3.5. The browser rules mode extracts explicit statements, exclusions, uncertain wording and missing decisions, then ranks questions by blocking impact and evidence so the reviewer can adjust the order. The deployed Python service uses FastAPI 0.170.8, Pydantic 2.14.4 and HTTPX. It requests structured output from `gemini-3.5-flash-lite` once per audit with `store: false`. Local mocks cover errors. A live Render salon analysis on `6d3c42ec` returned seven verified records (`0` rejected, `complete`). Each candidate must survive exact quotation matching and contextual Truth Gate checks before approval. The hardest part was preserving the correct occurrence of repeated text across masking and Python-to-JavaScript UTF-16 offset conversion. The browser keeps a reversible position map and verifies the original words after restoration.

## Changes since Round 1

We added a scope breakdown, an exclusion register and a reply preview. In the public salon test, three answers moved the score from 39% to 61% while launch payments stayed excluded. We added a separate local rules mode so people can use the application during service failures. Manual selection, explicit approval and editable output lines keep users in control of each commitment. A partial model response retains valid records and pauses gap detection. Render serves the full application. GitHub Pages hosts a browser-only backup. The comparison banner and automatic edit checking remain Round 3 work.

## Known limitations

AI requests depend on provider availability and quota. English rules can miss complex conditions or infer unnecessary gaps. Matching wording cannot prove intent. Masking may miss sensitive details. Free-tier Gemini processing may involve human review if enabled. Manual edits require a final human check. Reloading discards the session. No human-labelled accuracy results or volunteer feedback are available. A free Render deployment can take about a minute to wake.

## Improvement 1

Interactive Outcome Previews will let clients try alternative booking, ordering and sign-in behaviours before they choose one. They will see how a choice affects another customer before agreeing to the scope.

## Improvement 2

Independent Expectation Comparison will let the builder record a private expectation before the client answers a neutral question. The two answers will reveal matches, mismatches and unresolved decisions without leading the client.

## Improvement 3

Promise Checker will compare edited output with approved evidence before copying. It will flag changed quantities, exclusions, dates and tentative features that became promises, so the freelancer can restore the original, propose a change or ask the client.
