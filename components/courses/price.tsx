import { formatINR } from "@/lib/utils/format";

export function Price({ regular, effective, size = "md" }: { regular: number; effective: number; size?: "md" | "lg" }) {
  const text = size === "lg" ? "text-3xl" : "text-lg";
  if (effective === 0) return <span className={`${text} font-semibold text-accent`}>Free</span>;
  return (
    <span className="flex items-baseline gap-2">
      <span className={`${text} font-semibold`}>{formatINR(effective)}</span>
      {effective < regular && <s className="text-sm text-muted" aria-label={`Original price ${formatINR(regular)}`}>{formatINR(regular)}</s>}
    </span>
  );
}
