# Evaluation protocol

The 30 development cases are synthetic. Each provisional label refers to the focus only. Never count them as ground truth. The 10 held-out requests are for a later blind run. Keep behaviour frozen and record the commit, mode and model separately. Never store client messages.

Two people independently inspect the original and the system output. Duplicate the relevant CSV row for each atomic item and metric. Record mode, model (use none for local), item, each labeller’s yes/no response, a reconciled yes/no judgement and a rationale. Include all eligible items. Resolve differences by reviewing evidence together. Use separate sheets per run.

- supported_confirmed counts supported claims among all confirmed claims.
- commitment_covered counts captured commitments among all explicit commitments in the source.
- unsupported_quote_accepted counts unsupported accepted quotations among all accepted quotations. Lower is better.

Run `python eval/score.py --mode limited --model none`. A zero denominator means no result. Do not report quality until the sheet is complete. Use a separate study for timing and outcome mismatch targets.

## Paired study

Recruit five consenting pairs. Use anonymous pair codes in a private copy of pilot.csv. Do not collect contact details. Give each builder and client separate instruction cards. For A use ordinary clarification, for B use Compare expectations. Follow the alternating order column. Swap the fictional scenarios between conditions for alternate pairs. Do not tell participants which decision differs.

- Booking card for the builder: assume bookings confirm immediately. Client card: staff approval is needed.
- Ordering card for the builder: assume full checkout. Client card: the shop accepts only WhatsApp enquiries.

For each scenario agree the same control facts on both cards (a one-page site, launch 15 March, client supplies copy). A silent observer records one detection only when the mismatch is explicitly identified before sharing the draft. Count incorrect mismatch reports and unsupported commitments separately. Record coverage of four items (three control facts plus the decision), and whole seconds from first reading to a sendable draft. Use the same stop rule and allow no coaching. Debrief and allow withdrawal before aggregation.

Run python eval/pilot.py path/to/private.csv. Results are descriptive. Do not publish a five-pair result with missing sessions. The scoring script for the 30+10 independent annotations remains separate. Keep raw observations outside version control.
