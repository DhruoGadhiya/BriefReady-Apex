"""Score reconciled human judgements only. One row per atomic item."""
import csv
import argparse
from pathlib import Path
parser=argparse.ArgumentParser()
parser.add_argument("--mode",choices=["manual","limited","ai"],required=True)
parser.add_argument("--model",required=True)
parser.add_argument("--sheet",type=Path,default=Path(__file__).with_name("labels.csv"))
args=parser.parse_args()
rows=list(csv.DictReader(args.sheet.open(encoding="utf-8-sig")))
print("mode",args.mode,"model",args.model)
for metric in ("supported_confirmed","commitment_covered","unsupported_quote_accepted"):
    eligible=[r for r in rows if r["metric"]==metric and r["mode"]==args.mode and r["model"]==args.model and r["labeller_a"] and r["labeller_b"] and r["reconciled"] in ("yes","no")]
    print(metric, sum(r["reconciled"]=="yes" for r in eligible),"/",len(eligible), "no human labels" if not eligible else "")
