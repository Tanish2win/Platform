"use server";

import { createAdminClient } from "@/lib/supabase/admin";
import { newsletterSchema } from "@/lib/validations/newsletter";
import type { ActionState } from "@/lib/validations/auth";

export async function subscribeAction(_: ActionState, formData: FormData): Promise<ActionState> {
  const parsed = newsletterSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) {
    // A filled honeypot gets a normal-looking success so bots learn nothing.
    if (parsed.error.issues.some((i) => i.path[0] === "website")) return { success: "Thanks for subscribing." };
    return { fieldErrors: { email: [parsed.error.issues[0].message] } };
  }
  try {
    const { error } = await createAdminClient()
      .from("newsletter_subscribers")
      .upsert({ email: parsed.data.email }, { onConflict: "email", ignoreDuplicates: true });
    if (error) throw error;
  } catch (e) {
    console.error("[newsletter]", e instanceof Error ? e.message : e);
    return { error: "We couldn't subscribe you right now. Try again later." };
  }
  return { success: "Thanks for subscribing." };
}
