import type { DependencyRow } from "./hints";
import { reqCode } from "./storage";

function clip(text: string, max = 30) {
  return text.length > max ? text.slice(0, max - 1) + "…" : text;
}

export function DependencyMap({
  rows,
  codes,
  onSelect,
}: {
  rows: DependencyRow[];
  codes?: Record<string, string>;
  onSelect: (id: string) => void;
}) {
  if (!rows.length) {
    return <p className="empty">No linked blockers or dependencies found.</p>;
  }

  const targetIds: string[] = [];
  const targetMap = new Map<string, DependencyRow["targets"][number]>();
  for (const row of rows) {
    for (const t of row.targets) {
      if (!targetMap.has(t.id)) {
        targetMap.set(t.id, t);
        targetIds.push(t.id);
      }
    }
  }

  const rowH = 62;
  const nodeH = 44;
  const nodeW = 240;
  const leftX = 16;
  const rightX = 430;
  const svgW = rightX + nodeW + 16;
  const totalSlots = Math.max(rows.length, targetIds.length);
  const svgH = Math.max(160, totalSlots * rowH + 28);

  const leftY = (i: number) => 20 + i * rowH;
  const rightY = (id: string) => {
    const idx = targetIds.indexOf(id);
    return 20 + idx * rowH;
  };

  return (
    <div className="depMapWrap">
      <div className="depLegend">
        <span>
          <span className="legendLine verified" /> Verified blocker / condition
        </span>
        <span>
          <span className="legendLine suggested" /> Suggested topic link
        </span>
      </div>
      <div className="depSvgScroll">
        <svg
          width={svgW}
          height={svgH}
          viewBox={`0 0 ${svgW} ${svgH}`}
          role="img"
          aria-label="Requirement dependency map"
        >
          <defs>
            <marker
              id="arrow-verified"
              viewBox="0 0 10 10"
              refX="9"
              refY="5"
              markerWidth="6"
              markerHeight="6"
              orient="auto-start-reverse"
            >
              <path d="M 0 1 L 10 5 L 0 9 z" fill="#be123c" />
            </marker>
            <marker
              id="arrow-suggested"
              viewBox="0 0 10 10"
              refX="9"
              refY="5"
              markerWidth="6"
              markerHeight="6"
              orient="auto-start-reverse"
            >
              <path d="M 0 1 L 10 5 L 0 9 z" fill="#6366f1" />
            </marker>
          </defs>

          {rows.flatMap((row, bi) => {
            const x1 = leftX + nodeW;
            const y1 = leftY(bi) + nodeH / 2;
            const isVerified = row.kind === "verified";
            return row.targets.map((t) => {
              const x2 = rightX - 2;
              const y2 = rightY(t.id) + nodeH / 2;
              const mx = (x1 + x2) / 2;
              return (
                <path
                  key={`${row.blocker.id}->${t.id}`}
                  d={`M ${x1} ${y1} C ${mx} ${y1}, ${mx} ${y2}, ${x2} ${y2}`}
                  fill="none"
                  stroke={isVerified ? "#be123c" : "#6366f1"}
                  strokeWidth={isVerified ? 2 : 1.7}
                  strokeDasharray={isVerified ? undefined : "5 4"}
                  markerEnd={
                    isVerified
                      ? "url(#arrow-verified)"
                      : "url(#arrow-suggested)"
                  }
                />
              );
            });
          })}

          {rows.map((row, i) => {
            const y = leftY(i);
            const verifiedKind = row.kind === "verified";
            return (
              <g
                key={row.blocker.id}
                role="button"
                tabIndex={0}
                className="svgNode"
                onClick={() => onSelect(row.blocker.id)}
                onKeyDown={(e) => {
                  if (e.key === "Enter" || e.key === " ") {
                    e.preventDefault();
                    onSelect(row.blocker.id);
                  }
                }}
              >
                <rect
                  x={leftX}
                  y={y}
                  width={nodeW}
                  height={nodeH}
                  rx={8}
                  fill={verifiedKind ? "#fff1f2" : "#eef2ff"}
                  stroke={verifiedKind ? "#be123c" : "#6366f1"}
                  strokeWidth={1.5}
                />
                <text
                  x={leftX + 10}
                  y={y + 17}
                  fontSize="11"
                  fontWeight="700"
                  fill={verifiedKind ? "#9f1239" : "#4338ca"}
                >
                  {reqCode(codes, row.blocker.id)} ·{" "}
                  {verifiedKind ? "Verified" : "Suggested"}
                </text>
                <text x={leftX + 10} y={y + 33} fontSize="12" fill="#0f172a">
                  {clip(row.blocker.statement)}
                </text>
              </g>
            );
          })}

          {targetIds.map((id) => {
            const t = targetMap.get(id)!;
            const y = rightY(id);
            return (
              <g
                key={id}
                role="button"
                tabIndex={0}
                className="svgNode"
                onClick={() => onSelect(id)}
                onKeyDown={(e) => {
                  if (e.key === "Enter" || e.key === " ") {
                    e.preventDefault();
                    onSelect(id);
                  }
                }}
              >
                <rect
                  x={rightX}
                  y={y}
                  width={nodeW}
                  height={nodeH}
                  rx={8}
                  fill="#ffffff"
                  stroke="#94a3b8"
                  strokeWidth={1.3}
                />
                <text
                  x={rightX + 10}
                  y={y + 17}
                  fontSize="11"
                  fontWeight="700"
                  fill="#475569"
                >
                  {reqCode(codes, id)} · {t.category}
                </text>
                <text x={rightX + 10} y={y + 33} fontSize="12" fill="#0f172a">
                  {clip(t.statement)}
                </text>
              </g>
            );
          })}
        </svg>
      </div>
    </div>
  );
}
