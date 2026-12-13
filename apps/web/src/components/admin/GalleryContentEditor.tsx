"use client";

import { useState } from "react";
import { upsertContent, uploadImageAndUpdateContent } from "@/app/actions/content";
import { Button } from "@/components/ui/Button";

type ContentItem = {
  id: string;
  section: string;
  type: string;
  value: string;
};

const defaultGalleryItems = [
  { id: 1, category: "hair cuts", src: "https://images.unsplash.com/photo-1560066984-138dadb4c035?q=80&w=800&auto=format&fit=crop" },
  { id: 2, category: "hair stylist", src: "https://images.unsplash.com/photo-1570172619644-dfd03ed5d881?q=80&w=800&auto=format&fit=crop" },
  { id: 3, category: "coloring", src: "https://images.unsplash.com/photo-1522337660859-02fbefca4702?q=80&w=800&auto=format&fit=crop" },
  { id: 4, category: "smoothing", src: "https://images.unsplash.com/photo-1595476108010-b4d1f10d5e43?q=80&w=800&auto=format&fit=crop" },
  { id: 5, category: "hair cuts", src: "https://images.unsplash.com/photo-1616683693504-3ea7e9ad6fec?q=80&w=800&auto=format&fit=crop" },
  { id: 6, category: "hair stylist", src: "https://images.unsplash.com/photo-1580618672591-eb180b1a973f?q=80&w=800&auto=format&fit=crop" },
];

export default function GalleryContentEditor({ initialContent }: { initialContent: ContentItem[] }) {
  const contentMap = initialContent.reduce((acc, curr) => ({ ...acc, [curr.id]: curr.value }), {} as Record<string, string>);

  const [title, setTitle] = useState(contentMap["gallery_title"] || "Gallery");
  const [subtitle, setSubtitle] = useState(contentMap["gallery_subtitle"] || "A glimpse into our world of beauty and transformation.");
  
  const [loading, setLoading] = useState(false);

  const saveHero = async () => {
    setLoading(true);
    await upsertContent("gallery_title", "Gallery", "text", title);
    await upsertContent("gallery_subtitle", "Gallery", "text", subtitle);
    alert("Header section saved!");
    setLoading(false);
  };

  return (
    <div className="p-8 space-y-12 bg-white">
      {/* Hero Section */}
      <section className="space-y-6">
        <h2 className="text-2xl font-serif text-charcoal border-b pb-2">Gallery Header</h2>
        <div className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Title</label>
            <input type="text" value={title} onChange={e => setTitle(e.target.value)} className="w-full px-4 py-3 rounded-lg border focus:ring-2 focus:ring-gold-metallic" />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Subtitle</label>
            <textarea value={subtitle} onChange={e => setSubtitle(e.target.value)} className="w-full px-4 py-3 rounded-lg border focus:ring-2 focus:ring-gold-metallic min-h-[100px]" />
          </div>
          <Button onClick={saveHero} disabled={loading}>Save Header Section</Button>
        </div>
      </section>

      {/* Gallery Items Migration Notice */}
      <section className="p-6 bg-blue-50 border border-blue-200 rounded-xl">
        <h2 className="text-xl font-serif text-blue-800 font-bold mb-2">Pemberitahuan: Manajemen Galeri Baru</h2>
        <p className="text-sm text-blue-700">
          Upload dan pengaturan gambar atau video galeri sekarang telah dipindah ke tab <strong>"Gallery"</strong> di menu samping (sidebar). Fitur tersebut kini terhubung langsung dengan Neon Postgres, Neon Object Storage, dan Rust API!
        </p>
      </section>
    </div>
  );
}
