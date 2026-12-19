"use client";

import { useActionState } from "react";
import { Button } from "@/components/ui/button";
import { FormMessage } from "@/components/ui/form-message";
import { enrollFreeAction } from "@/app/(public)/courses/[slug]/actions";

export function FreeEnrollForm({ slug }: { slug: string }) {
  const [state, action, pending] = useActionState(enrollFreeAction, {});
  return (
    <form action={action} className="space-y-2">
      <input type="hidden" name="slug" value={slug} />
      <Button type="submit" size="lg" className="w-full" disabled={pending}>{pending ? "Enrolling…" : "Enrol for free"}</Button>
      <FormMessage error={state.error} />
    </form>
  );
}
