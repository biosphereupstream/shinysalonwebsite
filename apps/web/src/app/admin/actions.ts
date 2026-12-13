"use server";

import { revalidatePath } from "next/cache";
import { verifyAdmin } from "@/app/actions/admin";
import { rustApiFetch } from "@/lib/rust-api";
import { uploadToNeonBucket, deleteFromNeonBucket } from "@/lib/storage";
import type {
  BookingItem,
  ContactSubmission,
  DashboardPayload,
  GalleryItem,
  ServiceItem,
} from "@shiny/shared";

export async function fetchAdminDashboardData() {
  const authCheck = await verifyAdmin();
  if (authCheck.error) return { error: authCheck.error };

  const { data, error } = await rustApiFetch<DashboardPayload>("/api/v1/admin/dashboard", {
    auth: true,
  });
  if (error || !data) return { error: error || "Gagal memuat dashboard" };

  return {
    success: true,
    bookings: data.bookings ?? [],
    contacts: data.contacts ?? [],
    services: data.services ?? [],
  };
}

export async function fetchAdminBookings(filterStatus: string = "all") {
  const authCheck = await verifyAdmin();
  if (authCheck.error) return { error: authCheck.error };

  const { data, error } = await rustApiFetch<BookingItem[]>(
    `/api/v1/admin/bookings?status=${encodeURIComponent(filterStatus)}`,
    { auth: true }
  );
  if (error) return { error };
  return { success: true, data: data ?? [] };
}

export async function fetchAdminContacts() {
  const authCheck = await verifyAdmin();
  if (authCheck.error) return { error: authCheck.error };

  const { data, error } = await rustApiFetch<ContactSubmission[]>("/api/v1/admin/contacts", {
    auth: true,
  });
  if (error) return { error };
  return { success: true, data: data ?? [] };
}

export async function fetchAdminServices() {
  const authCheck = await verifyAdmin();
  if (authCheck.error) return { error: authCheck.error };

  const { data, error } = await rustApiFetch<ServiceItem[]>("/api/v1/admin/services", {
    auth: true,
  });
  if (error) return { error };
  return { success: true, data: data ?? [] };
}

export async function updateBookingStatus(bookingId: string, newStatus: string) {
  const authCheck = await verifyAdmin();
  if (authCheck.error) throw new Error(authCheck.error);

  const { error } = await rustApiFetch(`/api/v1/admin/bookings/${bookingId}`, {
    method: "PATCH",
    body: { status: newStatus },
    auth: true,
  });
  if (error) throw new Error(error);
  revalidatePath("/admin");
}

export async function deleteService(id: string) {
  const auth = await verifyAdmin();
  if (auth.error) return { error: auth.error };

  const { error } = await rustApiFetch(`/api/v1/admin/services/${id}`, {
    method: "DELETE",
    auth: true,
  });
  if (error) return { error };

  revalidatePath("/admin");
  revalidatePath("/services");
  return { success: true };
}

export async function fetchAdminGallery() {
  const auth = await verifyAdmin();
  if (auth.error) return { error: auth.error };

  const { data, error } = await rustApiFetch<GalleryItem[]>("/api/v1/admin/gallery", {
    auth: true,
  });
  if (error) return { error };
  return { success: true, data: data ?? [] };
}

export async function upsertGalleryItem(formData: FormData) {
  const auth = await verifyAdmin();
  if (auth.error) return { error: auth.error };

  const category = formData.get("category") as string;
  const file = formData.get("file") as File;
  if (!category || !file) {
    return { error: "Kategori dan file gambar wajib diisi" };
  }

  try {
    const ext = file.name.split(".").pop() || "jpg";
    const storagePath = `gallery/gallery-${Date.now()}.${ext}`;
    const uploaded = await uploadToNeonBucket("site-assets", storagePath, file);

    const { error } = await rustApiFetch("/api/v1/admin/gallery", {
      method: "POST",
      body: {
        category,
        image_url: uploaded.url,
        storage_path: storagePath,
      },
      auth: true,
    });

    if (error) {
      await deleteFromNeonBucket("site-assets", storagePath).catch(() => {});
      return { error };
    }

    revalidatePath("/admin");
    revalidatePath("/gallery");
    return { success: true };
  } catch (err: any) {
    return { error: err?.message || "Gagal mengunggah ke Neon Object Storage" };
  }
}

export async function deleteGalleryItem(id: string, storagePath: string) {
  const auth = await verifyAdmin();
  if (auth.error) return { error: auth.error };

  if (storagePath) {
    await deleteFromNeonBucket("site-assets", storagePath).catch(() => {});
  }

  const { error } = await rustApiFetch(`/api/v1/admin/gallery/${id}`, {
    method: "DELETE",
    auth: true,
  });
  if (error) return { error };

  revalidatePath("/admin");
  revalidatePath("/gallery");
  return { success: true };
}

export async function toggleServiceActive(serviceId: string, isActive: boolean) {
  const authCheck = await verifyAdmin();
  if (authCheck.error) throw new Error(authCheck.error);

  const { error } = await rustApiFetch(`/api/v1/admin/services/${serviceId}/toggle`, {
    method: "PATCH",
    body: { is_active: isActive },
    auth: true,
  });
  if (error) throw new Error(error);
  revalidatePath("/admin");
  revalidatePath("/services");
}

export async function upsertService(formData: FormData) {
  const authCheck = await verifyAdmin();
  if (authCheck.error) throw new Error(authCheck.error);

  const id = (formData.get("id") as string | null) || null;
  const category = formData.get("category") as string;
  const name = formData.get("name") as string;
  const price_from = parseInt(formData.get("price_from") as string, 10);
  const price_to_raw = formData.get("price_to") as string;
  const price_to = price_to_raw ? parseInt(price_to_raw, 10) : null;
  const description = (formData.get("description") as string) || null;
  const duration_minutes = parseInt(formData.get("duration_minutes") as string, 10) || 60;
  const duration_minutes_to_raw = formData.get("duration_minutes_to") as string;
  const duration_minutes_to = duration_minutes_to_raw
    ? parseInt(duration_minutes_to_raw, 10)
    : null;

  const { error } = await rustApiFetch("/api/v1/admin/services", {
    method: "POST",
    body: {
      id,
      category,
      name,
      price_from,
      price_to,
      description,
      duration_minutes,
      duration_minutes_to,
      is_active: true,
    },
    auth: true,
  });

  if (error) throw new Error(error);
  revalidatePath("/admin");
  revalidatePath("/services");
}

export async function deleteBooking(bookingId: string) {
  const authCheck = await verifyAdmin();
  if (authCheck.error) throw new Error(authCheck.error);

  const { error } = await rustApiFetch(`/api/v1/admin/bookings/${bookingId}`, {
    method: "DELETE",
    auth: true,
  });
  if (error) throw new Error(error);
  revalidatePath("/admin");
}

export async function updateBooking(bookingId: string, data: any) {
  const authCheck = await verifyAdmin();
  if (authCheck.error) throw new Error(authCheck.error);

  const { error } = await rustApiFetch(`/api/v1/admin/bookings/${bookingId}`, {
    method: "PATCH",
    body: data,
    auth: true,
  });
  if (error) throw new Error(error);
  revalidatePath("/admin");
}

export async function deleteBookings(bookingIds: string[]) {
  const authCheck = await verifyAdmin();
  if (authCheck.error) throw new Error(authCheck.error);

  const { error } = await rustApiFetch("/api/v1/admin/bookings/bulk-delete", {
    method: "POST",
    body: { ids: bookingIds },
    auth: true,
  });
  if (error) throw new Error(error);
  revalidatePath("/admin");
}

export async function deleteContactMessage(id: string) {
  const authCheck = await verifyAdmin();
  if (authCheck.error) throw new Error(authCheck.error);

  const { error } = await rustApiFetch(`/api/v1/admin/contacts/${id}`, {
    method: "DELETE",
    auth: true,
  });
  if (error) throw new Error(error);
  revalidatePath("/admin");
}

export async function updateContactMessage(id: string, data: any) {
  const authCheck = await verifyAdmin();
  if (authCheck.error) throw new Error(authCheck.error);

  const { error } = await rustApiFetch(`/api/v1/admin/contacts/${id}`, {
    method: "PATCH",
    body: data,
    auth: true,
  });
  if (error) throw new Error(error);
  revalidatePath("/admin");
}
