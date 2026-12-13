"use server";

import { verifyAdmin } from "./admin";
import { rustApiFetch } from "@/lib/rust-api";
import type { CustomerProfile } from "@shiny/shared";

export async function fetchAllCustomers() {
  const authCheck = await verifyAdmin();
  if (authCheck.error) return { error: authCheck.error, data: null };

  const { data, error } = await rustApiFetch<CustomerProfile[]>("/api/v1/admin/customers", {
    auth: true,
  });
  if (error) return { error, data: null };
  return { data: data ?? [], error: null };
}

export async function updateCustomerProfile(
  id: string,
  payload: { name?: string; phone?: string; notes?: string }
) {
  const authCheck = await verifyAdmin();
  if (authCheck.error) return { error: authCheck.error };

  const { error } = await rustApiFetch(`/api/v1/admin/customers/${encodeURIComponent(id)}`, {
    method: "PATCH",
    body: payload,
    auth: true,
  });
  if (error) return { error };
  return { success: true };
}

export async function sendPromotionalEmail(
  _email: string,
  _subject: string,
  _htmlContent: string
): Promise<{ success: boolean; error?: string }> {
  const authCheck = await verifyAdmin();
  if (authCheck.error) return { success: false, error: authCheck.error };

  return {
    success: false,
    error:
      "Layanan email promosi membutuhkan integrasi SMTP/Resend. Gunakan tombol WhatsApp untuk menghubungi pelanggan secara langsung.",
  };
}

export async function deleteCustomer(id: string) {
  const authCheck = await verifyAdmin();
  if (authCheck.error) return { error: authCheck.error };

  const { error } = await rustApiFetch(`/api/v1/admin/customers/${encodeURIComponent(id)}`, {
    method: "DELETE",
    auth: true,
  });
  if (error) return { error };
  return { success: true };
}

export async function bulkDeleteCustomers(ids: string[]) {
  const authCheck = await verifyAdmin();
  if (authCheck.error) return { error: authCheck.error };

  const { error } = await rustApiFetch("/api/v1/admin/customers/bulk-delete", {
    method: "POST",
    body: { ids },
    auth: true,
  });
  if (error) return { error };
  return { success: true };
}
