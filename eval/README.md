# Evaluation protocol

The 30 development cases are synthetic. Each provisional label refers to the focus only. Never count them as ground truth. The 10 held-out requests are for a later blind run. Keep behaviour frozen and record the commit, mode and model separately. Never store client messages.

Two people independently inspect the original and the system output. Duplicate the relevant CSV row for each atomic item and metric. Record mode, model (use none for local), item, each labeller’s yes/no response, a reconciled yes/no judgement and a rationale. Include all eligible items. Resolve differences by reviewing evidence together. Use separate sheets per run.

- supported_confirmed counts supported claims among all confirmed claims.
- commitment_covered counts captured commitments among all explicit commitments in the source.
- unsupported_quote_accepted counts unsupported accepted quotations among all accepted quotations. Lower is better.

Run `python eval/score.py --mode limited --model none`. A zero denominator means no result. Do not report quality until the sheet is complete. Use a separate study for timing and outcome mismatch targets.
