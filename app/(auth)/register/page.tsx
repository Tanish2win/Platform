import Link from "next/link";
import type { Metadata } from "next";
import { AuthShell } from "@/components/layout/auth-shell";
import { AuthForm } from "@/components/layout/auth-form";
import { registerAction } from "../actions";

export const metadata: Metadata = { title: "Create account" };

export default function RegisterPage() {
  return (
    <AuthShell title="Create your account" subtitle="Start learning with Studybelike.">
      <AuthForm
        action={registerAction} submitLabel="Create account" pendingLabel="Creating account…"
        fields={[
          { name: "fullName", label: "Full name", type: "text", autoComplete: "name" },
          { name: "email", label: "Email", type: "email", autoComplete: "email" },
          { name: "password", label: "Password", type: "password", autoComplete: "new-password",
            hint: "At least 8 characters, with a letter and a number." },
        ]}
      />
      <p className="text-sm text-muted">Already have an account? <Link href="/login" className="text-primary hover:underline">Log in</Link></p>
    </AuthShell>
  );
}
