"use server";

import { verifyAdmin } from "./admin";
import { rustApiFetch } from "@/lib/rust-api";
import { uploadToNeonBucket } from "@/lib/storage";
import type { SiteContentItem } from "@shiny/shared";
import { revalidatePath } from "next/cache";

export async function getContentBySection(section: string): Promise<SiteContentItem[]> {
  const { data, error } = await rustApiFetch<SiteContentItem[]>(
    `/api/v1/content?section=${encodeURIComponent(section)}`
  );
  if (error || !data) {
    console.error(`Error fetching content for ${section}:`, error);
    return [];
  }
  return data;
}

export async function getAllContent(): Promise<SiteContentItem[]> {
  const { data, error } = await rustApiFetch<SiteContentItem[]>("/api/v1/content");
  if (error || !data) {
    console.error("Error fetching all content:", error);
    return [];
  }
  return data;
}

export async function updateContent(id: string, value: string) {
  const authCheck = await verifyAdmin();
  if (authCheck.error) return { error: authCheck.error };

  const { error } = await rustApiFetch("/api/v1/admin/content", {
    method: "PUT",
    body: { id, value },
    auth: true,
  });

  if (error) return { error };
  revalidatePath("/");
  return { success: true };
}

export async function upsertContent(id: string, section: string, type: string, value: string) {
  const authCheck = await verifyAdmin();
  if (authCheck.error) return { error: authCheck.error };

  const { error } = await rustApiFetch("/api/v1/admin/content", {
    method: "PUT",
    body: { id, section, type, value },
    auth: true,
  });

  if (error) return { error };
  revalidatePath("/");
  return { success: true };
}

export async function uploadImageAndUpdateContent(id: string, formData: FormData) {
  const file = formData.get("file") as File;
  if (!file) return { error: "No file provided" };

  const authCheck = await verifyAdmin();
  if (authCheck.error) return { error: authCheck.error };

  try {
    const ext = file.name.split(".").pop() || "jpg";
    const key = `content/${id}-${Date.now()}.${ext}`;
    const uploaded = await uploadToNeonBucket("site-assets", key, file);

    const { error } = await rustApiFetch("/api/v1/admin/content", {
      method: "PUT",
      body: { id, section: "General", type: "image", value: uploaded.url },
      auth: true,
    });

    if (error) return { error };
    revalidatePath("/");
    return { success: true, url: uploaded.url };
  } catch (err: any) {
    return { error: err?.message || "Gagal mengunggah gambar" };
  }
}
