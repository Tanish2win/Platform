import type { Metadata } from "next";
import { adminContext } from "@/lib/auth/admin-context";
import { loadResourceFormData } from "../form-data";
import { ResourceForm } from "@/components/admin/resource-form";
import { Card, PageHeader } from "@/components/admin/ui";

export const metadata: Metadata = { title: "Add resource", robots: { index: false } };

export default async function NewResourcePage() {
  const { db } = await adminContext();
  const data = await loadResourceFormData(db);
  return (
    <>
      <PageHeader title="Add resource" />
      <Card><ResourceForm {...data} /></Card>
    </>
  );
}
