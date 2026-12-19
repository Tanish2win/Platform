import { PAYMENTS_ENABLED } from "@/lib/config";

/**
 * Phase 2: purchasing is not wired up yet, so we say so rather than show a dead button.
 * Phase 5 (Razorpay) turns this into a real checkout link; Phase 4 adds free enrolment.
 */
export function EnrollPanel({ slug, free }: { slug: string; free: boolean }) {
  if (!PAYMENTS_ENABLED) {
    return (
      <div className="space-y-2">
        <button type="button" disabled className="h-12 w-full cursor-not-allowed rounded-lg bg-primary/50 text-base font-medium text-white">
          {free ? "Enrol for free" : "Buy now"}
        </button>
        <p className="text-center text-sm text-muted">Enrolment opens soon.</p>
      </div>
    );
  }
  return (
    <a href={`/checkout/${slug}`} className="flex h-12 w-full items-center justify-center rounded-lg bg-primary text-base font-medium text-white hover:bg-primary-hover">
      {free ? "Enrol for free" : "Buy now"}
    </a>
  );
}
