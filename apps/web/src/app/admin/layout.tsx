import { verifyAdmin } from "@/app/actions/admin";
import { redirect } from "next/navigation";
import type { ReactNode } from "react";
import { AdminLayoutClient } from "@/components/admin/AdminLayoutClient";

export default async function AdminLayout({ children }: { children: ReactNode }) {
  const { success, user } = await verifyAdmin();
  if (!success || !user) redirect("/login");

  return (
    <AdminLayoutClient userEmail={user.email ?? ""}>
      {children}
    </AdminLayoutClient>
  );
}
