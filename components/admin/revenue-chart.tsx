import { formatINR } from "@/lib/utils/format";

type Point = { month: string; revenue_paise: number; orders: number };

/** Server-rendered SVG bar chart: no client JavaScript, accessible via the table fallback. */
export function RevenueChart({ data }: { data: Point[] }) {
  const max = Math.max(1, ...data.map((d) => d.revenue_paise));
  const W = 720, H = 180, pad = 24, bw = (W - pad * 2) / Math.max(1, data.length);
  const label = (iso: string) => new Date(iso).toLocaleDateString("en-IN", { month: "short", timeZone: "UTC" });
  if (data.every((d) => d.revenue_paise === 0)) return <p className="py-8 text-center text-sm text-muted">No verified payments yet. The chart fills in as students buy courses.</p>;
  return (
    <div className="overflow-x-auto">
      <svg role="img" aria-label={`Monthly revenue for the last ${data.length} months`} viewBox={`0 0 ${W} ${H + 28}`} className="min-w-[560px] w-full">
        <line x1={pad} x2={W - pad} y1={H} y2={H} stroke="var(--sb-border)" />
        {data.map((d, i) => {
          const h = Math.round((d.revenue_paise / max) * (H - 24));
          const x = pad + i * bw + bw * 0.15;
          return (
            <g key={d.month}>
              <rect x={x} y={H - h} width={bw * 0.7} height={h} rx={4} fill="var(--sb-primary)"><title>{`${label(d.month)}: ${formatINR(d.revenue_paise)} from ${d.orders} order(s)`}</title></rect>
              <text x={x + bw * 0.35} y={H + 16} textAnchor="middle" fontSize="11" fill="var(--sb-muted)">{label(d.month)}</text>
            </g>
          );
        })}
      </svg>
      <details className="mt-2 text-sm"><summary className="cursor-pointer text-primary">View as table</summary>
        <table className="mt-2 w-full text-left"><thead className="text-muted"><tr><th className="py-1 font-medium">Month</th><th className="font-medium">Revenue</th><th className="font-medium">Orders</th></tr></thead>
          <tbody>{data.map((d) => <tr key={d.month}><td className="py-1">{label(d.month)}</td><td>{formatINR(d.revenue_paise)}</td><td>{d.orders}</td></tr>)}</tbody></table></details>
    </div>
  );
}
