"use client";

import { useActionState } from "react";
import { subscribeAction } from "@/app/actions";
import { Button } from "@/components/ui/button";

export function NewsletterForm() {
  const [state, action, pending] = useActionState(subscribeAction, {});
  const err = state.fieldErrors?.email?.[0] ?? state.error;
  return (
    <form action={action} className="space-y-2" noValidate>
      <label htmlFor="newsletter-email" className="text-sm font-medium">Get study tips and new course updates</label>
      <div className="flex gap-2">
        <input id="newsletter-email" name="email" type="email" required autoComplete="email" placeholder="name@company.com"
          aria-invalid={!!err} aria-describedby="newsletter-msg"
          className="h-10 min-w-0 flex-1 rounded-lg border border-line bg-bg px-3 text-sm" />
        <input type="text" name="website" tabIndex={-1} autoComplete="off" aria-hidden className="hidden" />
        <Button type="submit" disabled={pending}>{pending ? "Subscribing…" : "Subscribe"}</Button>
      </div>
      <p id="newsletter-msg" role={err ? "alert" : "status"} className={`text-sm ${err ? "text-danger" : "text-success"}`}>
        {err ?? state.success}
      </p>
    </form>
  );
}
