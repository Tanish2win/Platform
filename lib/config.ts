export const SITE_NAME = "Studybelike";
export const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000";
export const CONTACT_EMAIL = process.env.NEXT_PUBLIC_CONTACT_EMAIL ?? "";
/** Flip to "true" only after Razorpay is configured and tested (Phase 5). */
export const PAYMENTS_ENABLED = process.env.NEXT_PUBLIC_PAYMENTS_ENABLED === "true";
export const CATALOG_PAGE_SIZE = 12;
