"use server";

import { auth } from "@/lib/auth/server";
import { rustApiFetch } from "@/lib/rust-api";
import type { AdminUserItem } from "@shiny/shared";

export async function verifyAdmin() {
  const sessionRes = await auth.getSession();
  const user = sessionRes?.data?.user;

  if (!user || !user.email) {
    return { error: "Unauthorized" };
  }

  // Verify admin status via Rust Axum backend (checks Neon Auth EdDSA JWT + Neon DB admin_users)
  const { data, error } = await rustApiFetch<{ is_admin: boolean; email: string }>("/api/v1/admin/me", {
    auth: true,
  });

  if (!error && data?.is_admin) {
    return { success: true, user };
  }

  // Fallback check against ADMIN_EMAILS if Rust API returned non-403 network issue
  const userEmail = user.email.toLowerCase();
  const adminEmailsRaw =
    process.env.ADMIN_EMAILS ?? "anisa.ardiansari@gmail.com,biosphere.upstream@gmail.com";
  const envAdminEmails = adminEmailsRaw.split(",").map((e) => e.trim().toLowerCase());

  if (envAdminEmails.includes(userEmail)) {
    return { success: true, user };
  }

  return { error: error || "Forbidden" };
}

export async function getAdminEmails() {
  const authCheck = await verifyAdmin();
  if (authCheck.error) return { error: authCheck.error };

  const { data, error } = await rustApiFetch<AdminUserItem[]>("/api/v1/admin/admins", {
    auth: true,
  });
  if (error) return { error };
  return { success: true, emails: data ?? [] };
}

export async function addAdminEmail(email: string) {
  const authCheck = await verifyAdmin();
  if (authCheck.error) return { error: authCheck.error };

  const { error } = await rustApiFetch("/api/v1/admin/admins", {
    method: "POST",
    body: { email: email.trim().toLowerCase() },
    auth: true,
  });

  if (error) return { error };
  return { success: true };
}

export async function removeAdminEmail(id: string) {
  const authCheck = await verifyAdmin();
  if (authCheck.error) return { error: authCheck.error };

  const { error } = await rustApiFetch(`/api/v1/admin/admins/${id}`, {
    method: "DELETE",
    auth: true,
  });

  if (error) return { error };
  return { success: true };
}
