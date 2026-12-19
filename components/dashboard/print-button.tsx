"use client";
export function PrintButton() {
  return <button type="button" onClick={() => window.print()} className="inline-flex h-10 items-center rounded-lg border border-line px-4 text-sm font-medium hover:bg-surface print:hidden">Print receipt</button>;
}
