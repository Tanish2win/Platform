import type { Metadata } from "next";
import { requireUser } from "@/lib/auth/session";
import { createClient } from "@/lib/supabase/server";
import { publicFileUrl } from "@/lib/supabase/public";
import { ActionForm, SubmitButton, TextField } from "@/components/admin/form";
import { AvatarUploader } from "@/components/dashboard/avatar-uploader";
import { Card } from "@/components/admin/ui";
import { changeEmailAction, changePasswordAction, updateProfileAction } from "./actions";

export const metadata: Metadata = { title: "Settings", robots: { index: false } };

export default async function SettingsPage() {
  const { user, profile } = await requireUser();
  const { data } = await (await createClient()).from("profiles").select("phone").eq("id", user.id).single();
  return (
    <div className="mx-auto w-full max-w-2xl space-y-6">
      <h1 className="text-2xl font-semibold tracking-tight">Settings</h1>
      <Card className="space-y-5"><h2 className="text-lg font-semibold">Profile</h2>
        <AvatarUploader userId={user.id} currentUrl={publicFileUrl("avatars", profile.avatar_path)} name={profile.full_name ?? user.email ?? ""} />
        <ActionForm action={updateProfileAction} className="space-y-4">
          <TextField name="fullName" label="Full name" required defaultValue={profile.full_name} maxLength={80} />
          <TextField name="phone" label="Phone (optional)" type="tel" defaultValue={data?.phone} />
          <SubmitButton>Save profile</SubmitButton>
        </ActionForm></Card>
      <Card className="space-y-4"><h2 className="text-lg font-semibold">Email</h2>
        <p className="text-sm text-muted">Signed in as <span className="font-medium text-ink">{user.email}</span>. Changing it requires confirming the new address.</p>
        <ActionForm action={changeEmailAction} className="space-y-4">
          <TextField name="email" label="New email address" type="email" required />
          <SubmitButton pending="Sending…">Change email</SubmitButton>
        </ActionForm></Card>
      <Card className="space-y-4"><h2 className="text-lg font-semibold">Password</h2>
        <ActionForm action={changePasswordAction} className="space-y-4">
          <TextField name="currentPassword" label="Current password" type="password" required />
          <TextField name="newPassword" label="New password" type="password" required hint="At least 8 characters, with a letter and a number." />
          <SubmitButton pending="Updating…">Update password</SubmitButton>
        </ActionForm></Card>
    </div>
  );
}
