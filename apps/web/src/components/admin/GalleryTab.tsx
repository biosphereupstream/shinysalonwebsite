"use client";

import { useState, useEffect } from "react";
import { fetchAdminGallery, upsertGalleryItem, deleteGalleryItem } from "@/app/admin/actions";
import { Button } from "@/components/ui/Button";
import { Loader2, Trash2 } from "lucide-react";
import Image from "next/image";

type GalleryItem = {
  id: string;
  category: string;
  image_url: string;
  storage_path: string;
  created_at: string;
};

const CATEGORIES = ["hair cuts", "hair treatment", "coloring", "smoothing"];

export default function GalleryTab() {
  const [items, setItems] = useState<GalleryItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [isUploading, setIsUploading] = useState(false);
  
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [category, setCategory] = useState(CATEGORIES[0]);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);

  useEffect(() => {
    loadGallery();
  }, []);

  const loadGallery = async () => {
    setLoading(true);
    const { data, error } = await fetchAdminGallery();
    if (error) {
      alert("Gagal memuat galeri: " + error);
    } else {
      setItems((data as GalleryItem[]) || []);
    }
    setLoading(false);
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      const file = e.target.files[0];
      setSelectedFile(file);
      setPreviewUrl(URL.createObjectURL(file));
    }
  };

  const handleUpload = async () => {
    if (!selectedFile) {
      alert("Pilih file gambar terlebih dahulu");
      return;
    }

    setIsUploading(true);
    const formData = new FormData();
    formData.append("file", selectedFile);
    formData.append("category", category);

    try {
      const res = await upsertGalleryItem(formData);
      if (res.error) {
        alert("Gagal mengunggah: " + res.error);
      } else {
        alert("Gambar berhasil diunggah!");
        setIsFormOpen(false);
        setSelectedFile(null);
        setPreviewUrl(null);
        loadGallery();
      }
    } catch (err: any) {
      alert("Error: " + err.message);
    }
    setIsUploading(false);
  };

  const handleDelete = async (id: string, storagePath: string) => {
    if (!confirm("Apakah Anda yakin ingin menghapus gambar ini?")) return;

    try {
      const res = await deleteGalleryItem(id, storagePath);
      if (res.error) {
        alert("Gagal menghapus: " + res.error);
      } else {
        loadGallery();
      }
    } catch (err: any) {
      alert("Error: " + err.message);
    }
  };

  if (loading && items.length === 0) {
    return (
      <div className="p-8 flex justify-center">
        <Loader2 className="animate-spin text-gray-400" size={32} />
      </div>
    );
  }

  return (
    <div className="p-8 space-y-6">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h2 className="text-2xl font-serif text-[#2C2C2C] font-bold">Gallery Management</h2>
          <p className="text-gray-500 font-sans mt-1">Kelola foto-foto galeri website.</p>
        </div>
        <Button onClick={() => setIsFormOpen(!isFormOpen)} disabled={isUploading}>
          {isFormOpen ? "Batal" : "+ Tambah Gambar"}
        </Button>
      </div>

      {isFormOpen && (
        <div className="bg-white p-6 rounded-2xl border border-gray-100 shadow-sm space-y-4">
          <h3 className="text-lg font-serif font-bold">Unggah Gambar Baru</h3>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Kategori</label>
              <select 
                value={category} 
                onChange={e => setCategory(e.target.value)}
                className="w-full border border-gray-200 rounded-lg px-3 py-2 focus:outline-none focus:border-[#D4AF37]"
              >
                {CATEGORIES.map(c => (
                  <option key={c} value={c}>{c}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Pilih Gambar</label>
              <input 
                type="file" 
                accept="image/*,video/*"
                onChange={handleFileChange}
                className="w-full text-sm text-gray-500 file:mr-4 file:py-2 file:px-4 file:rounded-full file:border-0 file:text-sm file:font-semibold file:bg-[#D4AF37]/10 file:text-[#D4AF37] hover:file:bg-[#D4AF37]/20"
              />
            </div>
          </div>
          
          {previewUrl && (
            <div className="mt-4">
              <p className="text-sm font-medium text-gray-700 mb-2">Preview:</p>
              {selectedFile?.type.startsWith("video/") ? (
                <video src={previewUrl!} className="h-48 object-cover rounded-lg border border-gray-200" controls />
              ) : (
                <img src={previewUrl!} alt="Preview" className="h-48 object-cover rounded-lg border border-gray-200" />
              )}
            </div>
          )}

          <div className="pt-2 flex justify-end">
            <Button onClick={handleUpload} disabled={!selectedFile || isUploading}>
              {isUploading ? <Loader2 size={16} className="animate-spin mr-2" /> : null}
              Unggah Gambar
            </Button>
          </div>
        </div>
      )}

      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-6">
        {items.map((item) => (
          <div key={item.id} className="relative group bg-white rounded-xl overflow-hidden border border-gray-100 shadow-sm">
            <div className="aspect-[4/5] relative">
              {item.image_url.match(/\.(mp4|webm|ogg)$/i) ? (
                <video src={item.image_url} className="object-cover w-full h-full" muted autoPlay loop playsInline />
              ) : (
                <img src={item.image_url} alt={item.category} className="object-cover w-full h-full" />
              )}
            </div>
            <div className="absolute inset-0 bg-black/60 opacity-0 group-hover:opacity-100 transition-opacity flex flex-col items-center justify-center p-4">
              <span className="text-white font-sans text-sm font-medium bg-black/50 px-3 py-1 rounded-full mb-3">
                {item.category}
              </span>
              <button 
                onClick={() => handleDelete(item.id, item.storage_path)}
                className="bg-red-600 hover:bg-red-700 text-white p-2 rounded-full transition-colors shadow-lg"
              >
                <Trash2 size={18} />
              </button>
            </div>
          </div>
        ))}

        {items.length === 0 && !loading && (
          <div className="col-span-full py-12 text-center bg-white rounded-2xl border border-gray-100 shadow-sm">
            <p className="text-gray-500 font-sans">Belum ada gambar di galeri.</p>
          </div>
        )}
      </div>
    </div>
  );
}
