"use server";

import { isSlotClosed } from "@shiny/shared/holidays";
import type { BookedSlot } from "@shiny/shared";
import { rustApiFetch } from "@/lib/rust-api";
import { uploadToNeonBucket } from "@/lib/storage";
import { auth } from "@/lib/auth/server";

export type { BookedSlot };

export type BookingPayload = {
  service: string;
  date: string;
  time: string;
  name: string;
  email: string;
  phone: string;
  userId: string | null;
  stylist: string;
};

export async function submitBooking(payload: BookingPayload, formData?: FormData) {
  if (isSlotClosed(payload.date, payload.time)) {
    return { error: "Maaf, salon libur atau tutup pada jadwal yang Anda pilih." };
  }

  let attachmentUrl: string | null = null;
  let attachmentKey: string | null = null;

  if (formData) {
    const file = formData.get("file") as File | null;
    if (file && file.size > 0) {
      try {
        const ext = file.name.split(".").pop() || "bin";
        const key = `bookings/${Date.now()}-${Math.random().toString(36).slice(2, 8)}.${ext}`;
        const uploaded = await uploadToNeonBucket("booking-attachments", key, file);
        attachmentKey = uploaded.key;
        attachmentUrl = uploaded.url;
      } catch (err: any) {
        return { error: "Gagal mengunggah lampiran: " + (err?.message || "storage error") };
      }
    }
  }

  let sessionUserId = payload.userId;
  try {
    const sess = await auth.getSession();
    if (sess?.data?.user?.id) {
      sessionUserId = sess.data.user.id;
    }
  } catch {
    // Guest booking allowed
  }

  const { error } = await rustApiFetch("/api/v1/bookings", {
    method: "POST",
    body: {
      service: payload.service,
      date: payload.date,
      time: payload.time,
      name: payload.name,
      email: payload.email,
      phone: payload.phone,
      stylist: payload.stylist,
      user_id: sessionUserId,
      attachment_url: attachmentUrl,
      attachment_key: attachmentKey,
    },
  });

  if (error) {
    return { error };
  }

  return { success: true };
}

export async function getBookedSlots(month: string): Promise<BookedSlot[]> {
  const { data, error } = await rustApiFetch<BookedSlot[]>(
    `/api/v1/bookings/slots?month=${encodeURIComponent(month)}`
  );
  if (error || !data) return [];
  return data;
}

export async function checkSlotAvailable(date: string, time: string): Promise<boolean> {
  if (isSlotClosed(date, time)) return false;

  const { data, error } = await rustApiFetch<{ available: boolean }>(
    `/api/v1/bookings/check?date=${encodeURIComponent(date)}&time=${encodeURIComponent(time)}`
  );
  if (error || !data) return false;
  return Boolean(data.available);
}
