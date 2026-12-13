"use client";

import { useState, useTransition } from "react";
import { Edit, Trash2, X, Loader2, Mail, MessageCircle } from "lucide-react";
import { updateContactMessage, deleteContactMessage } from "@/app/admin/actions";
import { useRouter } from "next/navigation";

export function ContactActions({ contact }: { contact: any }) {
  const [isEditOpen, setIsEditOpen] = useState(false);
  const [isDeleting, startDeleteTransition] = useTransition();
  const [isSaving, startSaveTransition] = useTransition();
  const router = useRouter();

  const [formData, setFormData] = useState({
    name: contact.name || "",
    email: contact.email || "",
    phone: contact.phone || "",
    message: contact.message || "",
  });

  const handleDelete = () => {
    if (confirm("Apakah Anda yakin ingin menghapus pesan ini?")) {
      startDeleteTransition(async () => {
        try {
          await deleteContactMessage(contact.id);
          router.refresh();
        } catch (err) {
          console.error(err);
          alert("Gagal menghapus pesan");
        }
      });
    }
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    startSaveTransition(async () => {
      try {
        await updateContactMessage(contact.id, formData);
        setIsEditOpen(false);
        router.refresh();
      } catch (err) {
        console.error(err);
        alert("Gagal mengupdate pesan");
      }
    });
  };

  const replyWa = () => {
    let phone = formData.phone?.replace(/\D/g, "");
    if (!phone) {
      alert("Nomor telepon tidak tersedia.");
      return;
    }
    if (phone.startsWith("0")) phone = "62" + phone.slice(1);
    const text = encodeURIComponent(`Halo ${formData.name},\n\nTerima kasih telah menghubungi Shiny Salon.`);
    window.open(`https://wa.me/${phone}?text=${text}`, "_blank");
  };

  return (
    <>
      <div className="flex items-center gap-2 mt-4">
        <a
          href={`mailto:${formData.email}`}
          className="p-1.5 text-blue-600 bg-blue-50 hover:bg-blue-100 rounded transition-colors"
          title="Balas via Email"
        >
          <Mail size={14} />
        </a>
        <button
          onClick={replyWa}
          className="p-1.5 text-green-600 bg-green-50 hover:bg-green-100 rounded transition-colors"
          title="Balas via WhatsApp"
        >
          <MessageCircle size={14} />
        </button>
        <button
          onClick={() => setIsEditOpen(true)}
          className="p-1.5 text-orange-600 bg-orange-50 hover:bg-orange-100 rounded transition-colors"
          title="Edit"
        >
          <Edit size={14} />
        </button>
        <button
          onClick={handleDelete}
          disabled={isDeleting}
          className="p-1.5 text-red-600 bg-red-50 hover:bg-red-100 rounded transition-colors disabled:opacity-50"
          title="Hapus"
        >
          {isDeleting ? <Loader2 size={14} className="animate-spin" /> : <Trash2 size={14} />}
        </button>
      </div>

      {isEditOpen && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl p-6 w-full max-w-md shadow-xl relative animate-in fade-in zoom-in-95 duration-200">
            <button
              onClick={() => setIsEditOpen(false)}
              className="absolute top-4 right-4 text-gray-400 hover:text-gray-600 transition-colors"
            >
              <X size={20} />
            </button>

            <h3 className="text-xl font-serif text-[#2C2C2C] font-bold mb-4">Edit Pesan Kontak</h3>

            <form onSubmit={handleSave} className="space-y-4">
              <div>
                <label className="block text-sm text-gray-600 mb-1">Nama</label>
                <input
                  required
                  value={formData.name}
                  onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                  className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-[#D4AF37]"
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm text-gray-600 mb-1">Telepon</label>
                  <input
                    value={formData.phone}
                    onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                    className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-[#D4AF37]"
                  />
                </div>
                <div>
                  <label className="block text-sm text-gray-600 mb-1">Email</label>
                  <input
                    type="email"
                    value={formData.email}
                    onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                    className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-[#D4AF37]"
                  />
                </div>
              </div>

              <div>
                <label className="block text-sm text-gray-600 mb-1">Pesan</label>
                <textarea
                  required
                  rows={4}
                  value={formData.message}
                  onChange={(e) => setFormData({ ...formData, message: e.target.value })}
                  className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-[#D4AF37]"
                />
              </div>

              <div className="pt-2 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setIsEditOpen(false)}
                  className="px-4 py-2 text-sm font-sans text-gray-600 hover:bg-gray-100 rounded-lg transition-colors"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={isSaving}
                  className="px-4 py-2 bg-[#2C2C2C] hover:bg-[#D4AF37] text-white text-sm font-sans font-medium rounded-lg transition-colors flex items-center gap-2 disabled:opacity-50"
                >
                  {isSaving && <Loader2 size={14} className="animate-spin" />}
                  Simpan Perubahan
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </>
  );
}
