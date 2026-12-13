import { rustApiFetch } from "@/lib/rust-api";
import type { GalleryItem } from "@shiny/shared";
import GalleryClient from "./GalleryClient";

export const revalidate = 0;

export default async function Gallery() {
  const { data, error } = await rustApiFetch<GalleryItem[]>("/api/v1/gallery");
  if (error) {
    console.error("Error fetching gallery items from Rust API:", error);
  }
  return <GalleryClient galleryItems={data || []} />;
}
