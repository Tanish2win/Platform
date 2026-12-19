import Link from "next/link";
import type { Metadata } from "next";
import { AuthShell } from "@/components/layout/auth-shell";
import { AuthForm } from "@/components/layout/auth-form";
import { loginAction } from "../actions";

export const metadata: Metadata = { title: "Log in" };
const notices: Record<string, string> = {
  suspended: "This account is suspended. Contact support for help.",
  link: "That link is invalid or has expired. Try again.",
};

export default async function LoginPage({ searchParams }: PageProps<"/login">) {
  const sp = await searchParams;
  const next = typeof sp.next === "string" ? sp.next : "";
  const notice = typeof sp.error === "string" ? notices[sp.error] : undefined;
  return (
    <AuthShell title="Welcome back" subtitle="Log in to continue learning.">
      {notice ? <p role="alert" className="text-sm text-danger">{notice}</p> : null}
      <AuthForm
        action={loginAction} submitLabel="Log in" pendingLabel="Logging in…" hidden={{ next }}
        fields={[
          { name: "email", label: "Email", type: "email", autoComplete: "email" },
          { name: "password", label: "Password", type: "password", autoComplete: "current-password" },
        ]}
      />
      <div className="flex justify-between text-sm">
        <Link href="/forgot-password" className="text-primary hover:underline">Forgot password?</Link>
        <Link href="/register" className="text-primary hover:underline">Create an account</Link>
      </div>
    </AuthShell>
  );
}
