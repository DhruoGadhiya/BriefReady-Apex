import { ShieldCheck } from "lucide-react";

export type GateAudit = {
  model: string;
  completeness: "complete" | "partial";
  totalItems: number;
  exactQuotes: number;
  rejectedCount: number;
  localRecovered: number;
  exclusions: number;
  ambiguities: number;
  conflicts: number;
  currencyUnspecified: number;
  elapsedMs: number;
};

export function TruthGateCard({ audit }: { audit: GateAudit }) {
  return (
    <details className="truthGate">
      <summary>
        <ShieldCheck />
        <span>
          Truth Gate · <strong>{audit.exactQuotes}</strong> exact quote
          {audit.exactQuotes === 1 ? "" : "s"} ·{" "}
          <strong>{audit.rejectedCount}</strong> rejected ·{" "}
          <strong>{audit.exclusions}</strong> excluded ·{" "}
          <span className="reqId">{audit.model}</span>
          {audit.elapsedMs > 0 ? ` · ${Math.round(audit.elapsedMs)} ms` : ""}
        </span>
      </summary>
      <div className="truthGateGrid">
        <div>
          <small>Completeness</small>
          <strong>{audit.completeness}</strong>
        </div>
        <div>
          <small>Exact quotes</small>
          <strong>{audit.exactQuotes}</strong>
        </div>
        <div>
          <small>Rejected unverified</small>
          <strong>{audit.rejectedCount}</strong>
        </div>
        <div>
          <small>Local span recovery</small>
          <strong>{audit.localRecovered}</strong>
        </div>
        <div>
          <small>Exclusions kept</small>
          <strong>{audit.exclusions}</strong>
        </div>
        <div>
          <small>Open ambiguities</small>
          <strong>{audit.ambiguities}</strong>
        </div>
        <div>
          <small>Conflicts flagged</small>
          <strong>{audit.conflicts}</strong>
        </div>
        <div>
          <small>No-currency amounts</small>
          <strong>{audit.currencyUnspecified}</strong>
        </div>
      </div>
      <p className="hint">
        Deterministic checks verify schema, exact quotes, UTF-16 offsets,
        negations/exclusions, tentative phrases, amounts, dates, and conflicts.
      </p>
    </details>
  );
}
