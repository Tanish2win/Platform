import Link from "next/link";
export function Logo() {
  return (
    <Link href="/" className="text-lg font-semibold tracking-tight text-navy">
      Study<span className="text-primary">belike</span>
    </Link>
  );
}
