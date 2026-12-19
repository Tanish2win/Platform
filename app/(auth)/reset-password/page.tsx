import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { AuthShell } from "@/components/layout/auth-shell";
import { AuthForm } from "@/components/layout/auth-form";
import { getUser } from "@/lib/auth/session";
import { resetPasswordAction } from "../actions";

export const metadata: Metadata = { title: "Choose a new password" };

export default async function ResetPasswordPage() {
  if (!(await getUser())) redirect("/login?error=link");   // reached only via a valid reset link
  return (
    <AuthShell title="Choose a new password">
      <AuthForm
        action={resetPasswordAction} submitLabel="Save password" pendingLabel="Saving…"
        fields={[{ name: "password", label: "New password", type: "password", autoComplete: "new-password",
          hint: "At least 8 characters, with a letter and a number." }]}
      />
    </AuthShell>
  );
}
