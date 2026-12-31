"""Aggregate anonymous paired sessions without manufacturing missing observations."""

import csv
import sys
from pathlib import Path
from statistics import median

FIELDS = [
    "pair",
    "condition",
    "order",
    "detected",
    "false_positives",
    "unsupported_promises",
    "covered",
    "expected",
    "seconds",
]


def report(rows):
    pairs = {}
    for row in rows:
        pair, condition = row["pair"], row["condition"]
        if not row["seconds"].strip():
            continue
        if not pair or condition not in ("A", "B") or condition in pairs.get(pair, {}):
            raise ValueError("Invalid or duplicate pair and condition")
        r = {k: int(row[k]) for k in FIELDS[2:]}
        if (
            min(r.values()) < 0
            or r["seconds"] == 0
            or r["expected"] == 0
            or r["covered"] > r["expected"]
            or r["detected"] > 1
            or r["order"] not in (1, 2)
        ):
            raise ValueError("Invalid observation")
        pairs.setdefault(pair, {})[condition] = r
    complete = [p for p in pairs.values() if len(p) == 2]
    if not complete:
        return "No completed human pairs. No measured results."
    if any(p["A"]["order"] == p["B"]["order"] for p in complete):
        raise ValueError("Each pair must complete both conditions in different slots")
    lines = [f"Complete pairs {len(complete)} of {len(pairs)} started"]
    for c in "AB":

        def total(k, condition=c):
            return sum(p[condition][k] for p in complete)

        lines.append(
            f"{c} detected {total('detected')}/{len(complete)}, false positives {total('false_positives')}, unsupported promises {total('unsupported_promises')}, coverage {total('covered')}/{total('expected')}"
        )
    comparable = [
        p
        for p in complete
        if p["A"]["covered"] * p["B"]["expected"]
        == p["B"]["covered"] * p["A"]["expected"]
        and p["A"]["covered"] > 0
    ]
    if comparable:
        a, b = [median(p[c]["seconds"] for p in comparable) for c in "AB"]
        lines.append(
            f"Matched coverage pairs {len(comparable)}, median seconds A {a}, B {b}, reduction {(a - b) / a:.1%}"
        )
    else:
        lines.append("No pairs with equal positive coverage for timing")
    return "\n".join(lines)


if __name__ == "__main__":
    path = (
        Path(sys.argv[1])
        if len(sys.argv) > 1
        else Path(__file__).with_name("pilot.csv")
    )
    with path.open(encoding="utf-8-sig", newline="") as f:
        print(report(csv.DictReader(f)))
