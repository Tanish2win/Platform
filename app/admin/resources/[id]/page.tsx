import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { adminContext } from "@/lib/auth/admin-context";
import { isUuid } from "@/lib/admin/action-helpers";
import { loadResourceFormData } from "../form-data";
import { ResourceForm } from "@/components/admin/resource-form";
import { ActionForm, SubmitButton } from "@/components/admin/form";
import { Card, LinkButton, PageHeader } from "@/components/admin/ui";
import { deleteResourceAction, grantAccessAction, revokeAccessAction } from "../actions";

export const metadata: Metadata = { title: "Edit resource", robots: { index: false } };

export default async function EditResourcePage({ params, searchParams }: PageProps<"/admin/resources/[id]">) {
  const { db } = await adminContext();
  const { id } = await params;
  if (!isUuid(id)) notFound();
  const created = (await searchParams).created === "1";

  const [{ data: r }, form, { data: grants }] = await Promise.all([
    db.from("resources").select("*").eq("id", id).maybeSingle(),
    loadResourceFormData(db),
    db.from("resource_access_grants").select("user_id,granted_at,profile:profiles(full_name,email)").eq("resource_id", id).order("granted_at", { ascending: false }),
  ]);
  if (!r) notFound();
  const external = r.kind === "link" || r.kind === "video_ref";

  return (
    <div className="space-y-6">
      <PageHeader title={r.title} actions={<>
        <LinkButton variant="outline" href={`/api/resources/${r.id}/download`}>{external ? "Open link" : "Preview / download"}</LinkButton>
        <LinkButton variant="outline" href="/admin/resources">All resources</LinkButton></>} />
      {created && <p role="status" className="rounded-lg border border-success px-3 py-2 text-sm text-success">Resource created.</p>}
      <Card><ResourceForm resource={r} {...form} /></Card>

      {r.visibility === "specific" && (
        <Card className="space-y-4">
          <h2 className="text-lg font-semibold">Students with access</h2>
          <ActionForm action={grantAccessAction} className="flex flex-wrap items-end gap-2">
            <input type="hidden" name="resource_id" value={r.id} />
            <div className="min-w-60 flex-1 space-y-1.5"><label htmlFor="grant-email" className="text-sm font-medium">Student email</label>
              <input id="grant-email" name="email" type="email" required className="h-10 w-full rounded-lg border border-line bg-bg px-3 text-sm" /></div>
            <SubmitButton>Grant access</SubmitButton>
          </ActionForm>
          {(grants ?? []).length === 0 ? <p className="text-sm text-muted">No one has been granted access yet.</p> : (
            <ul className="divide-y divide-line rounded-xl border border-line">
              {(grants ?? []).map((g) => {
                const p = g.profile as unknown as { full_name: string | null; email: string | null } | null;
                return (
                  <li key={g.user_id} className="flex items-center justify-between gap-3 p-3 text-sm">
                    <span>{p?.full_name ?? "Student"} <span className="text-muted">{p?.email}</span></span>
                    <ActionForm action={revokeAccessAction} confirm="Remove this student's access?">
                      <input type="hidden" name="resource_id" value={r.id} /><input type="hidden" name="user_id" value={g.user_id} />
                      <SubmitButton variant="outline" pending="…">Remove</SubmitButton>
                    </ActionForm>
                  </li>
                );
              })}
            </ul>
          )}
        </Card>
      )}

      <Card className="space-y-3 border-danger/40">
        <h2 className="text-lg font-semibold text-danger">Delete resource</h2>
        <p className="text-sm text-muted">Removes the resource{external ? "" : " and its stored file"}. Students lose access immediately.</p>
        <ActionForm action={deleteResourceAction} confirm={`Permanently delete "${r.title}"?`}>
          <input type="hidden" name="id" value={r.id} />
          <SubmitButton variant="outline" className="border-danger text-danger">Delete resource</SubmitButton>
        </ActionForm>
      </Card>
    </div>
  );
}
