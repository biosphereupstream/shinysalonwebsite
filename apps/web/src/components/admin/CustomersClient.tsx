"use client";

import React, { useState, useEffect } from "react";
import { Users, Mail, Edit, Phone, Trash2, Send, MessageCircle, CheckSquare, Square } from "lucide-react";
import { fetchAllCustomers, updateCustomerProfile, sendPromotionalEmail, deleteCustomer, bulkDeleteCustomers } from "@/app/actions/customers";

type Profile = {
  id: string;
  name: string;
  email: string;
  phone: string | null;
  notes: string | null;
  created_at: string;
};

export default function CustomersClient() {
  const [customers, setCustomers] = useState<Profile[]>([]);
  const [loading, setLoading] = useState(true);
  const [selected, setSelected] = useState<Set<string>>(new Set());

  // Modals
  const [editingCustomer, setEditingCustomer] = useState<Profile | null>(null);
  const [promoCustomer, setPromoCustomer] = useState<Profile | null>(null);

  // Form state
  const [editForm, setEditForm] = useState({ name: "", phone: "", notes: "" });
  const [promoForm, setPromoForm] = useState({ subject: "", content: "" });
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => { fetchCustomers(); }, []);

  const fetchCustomers = async () => {
    setLoading(true);
    const { data, error } = await fetchAllCustomers();
    if (!error && data) setCustomers(data as Profile[]);
    else if (error) console.error("Error fetching customers:", error);
    setLoading(false);
  };

  // Selection
  const allSelected = customers.length > 0 && selected.size === customers.length;
  const someSelected = selected.size > 0;

  const toggleSelectAll = () => {
    if (allSelected) {
      setSelected(new Set());
    } else {
      setSelected(new Set(customers.map((c) => c.id)));
    }
  };

  const toggleSelect = (id: string) => {
    const next = new Set(selected);
    if (next.has(id)) next.delete(id);
    else next.add(id);
    setSelected(next);
  };

  // Delete single
  const handleDelete = async (c: Profile) => {
    if (!confirm(`Hapus pelanggan "${c.name || c.email}"? Data ini tidak bisa dikembalikan.`)) return;
    const { error } = await deleteCustomer(c.id);
    if (error) alert("Gagal menghapus: " + error);
    else {
      setCustomers((prev) => prev.filter((x) => x.id !== c.id));
      setSelected((prev) => { const n = new Set(prev); n.delete(c.id); return n; });
    }
  };

  // Bulk delete
  const handleBulkDelete = async () => {
    if (!confirm(`Hapus ${selected.size} pelanggan terpilih?`)) return;
    const ids = Array.from(selected);
    const { error } = await bulkDeleteCustomers(ids);
    if (error) alert("Gagal menghapus: " + error);
    else {
      setCustomers((prev) => prev.filter((c) => !ids.includes(c.id)));
      setSelected(new Set());
    }
  };

  // WhatsApp
  const openWhatsApp = (c: Profile) => {
    if (!c.phone) { alert("Pelanggan ini tidak memiliki nomor WhatsApp."); return; }
    const phone = c.phone.replace(/\D/g, "").replace(/^0/, "62");
    const msg = encodeURIComponent(`Halo ${c.name || "Pelanggan"}, kami dari Shiny Salon ingin menghubungi Anda 😊`);
    window.open(`https://wa.me/${phone}?text=${msg}`, "_blank");
  };

  // Edit
  const openEditModal = (c: Profile) => {
    setEditingCustomer(c);
    setEditForm({ name: c.name || "", phone: c.phone || "", notes: c.notes || "" });
  };

  const handleEditSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingCustomer) return;
    setSubmitting(true);
    const { success, error } = await updateCustomerProfile(editingCustomer.id, editForm);
    if (success) {
      setEditingCustomer(null);
      await fetchCustomers();
    } else alert("Gagal: " + error);
    setSubmitting(false);
  };

  // Promo Email
  const openPromoModal = (c: Profile) => {
    setPromoCustomer(c);
    setPromoForm({
      subject: "Promo Spesial dari Shiny Salon!",
      content: `Halo ${c.name || "Pelanggan Setia"},\n\nKami punya promo menarik khusus untuk Anda...`,
    });
  };

  const handlePromoSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!promoCustomer) return;
    if (!confirm(`Kirim email ke ${promoCustomer.email}?`)) return;
    setSubmitting(true);
    const htmlContent = promoForm.content.replace(/\n/g, "<br />");
    const { success, error } = await sendPromotionalEmail(promoCustomer.email, promoForm.subject, htmlContent);
    if (success) setPromoCustomer(null);
    else alert("Gagal: " + error);
    setSubmitting(false);
  };

  return (
    <div className="space-y-6 relative">
      <div className="flex items-start justify-between">
        <div>
          <h1 className="text-3xl font-serif text-[#2C2C2C] font-bold">Data Pelanggan</h1>
          <p className="text-gray-500 font-sans mt-1">Kelola data pelanggan dan kirim penawaran khusus.</p>
        </div>
        {someSelected && (
          <button
            onClick={handleBulkDelete}
            className="flex items-center gap-2 px-4 py-2 bg-red-500 text-white text-sm rounded-xl hover:bg-red-600 transition-colors font-medium shadow-sm"
          >
            <Trash2 size={16} />
            Hapus {selected.size} Terpilih
          </button>
        )}
      </div>

      <div className="bg-white rounded-2xl border border-gray-100 shadow-sm overflow-hidden">
        {loading ? (
          <div className="py-16 text-center text-gray-400">Memuat data...</div>
        ) : customers.length === 0 ? (
          <div className="py-16 text-center">
            <Users size={40} className="mx-auto text-gray-300 mb-3" />
            <p className="text-gray-400 font-sans">Belum ada pelanggan terdaftar</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left font-sans">
              <thead>
                <tr className="bg-[#FAFAFA] border-b border-gray-100">
                  {/* Select All checkbox */}
                  <th className="px-4 py-4 w-10">
                    <button onClick={toggleSelectAll} className="text-gray-400 hover:text-gray-700 transition-colors">
                      {allSelected ? (
                        <CheckSquare size={20} className="text-red-500" />
                      ) : (
                        <Square size={20} />
                      )}
                    </button>
                  </th>
                  <th className="px-4 py-4 text-xs font-semibold text-gray-500 uppercase tracking-wider">Nama & Kontak</th>
                  <th className="px-4 py-4 text-xs font-semibold text-gray-500 uppercase tracking-wider">Catatan</th>
                  <th className="px-4 py-4 text-xs font-semibold text-gray-500 uppercase tracking-wider">Bergabung</th>
                  <th className="px-4 py-4 text-xs font-semibold text-gray-500 uppercase tracking-wider text-right">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {customers.map((c) => (
                  <tr
                    key={c.id}
                    className={`hover:bg-gray-50/50 transition-colors ${selected.has(c.id) ? "bg-red-50/40" : ""}`}
                  >
                    <td className="px-4 py-4">
                      <button onClick={() => toggleSelect(c.id)} className="text-gray-400 hover:text-red-500 transition-colors">
                        {selected.has(c.id) ? (
                          <CheckSquare size={18} className="text-red-500" />
                        ) : (
                          <Square size={18} />
                        )}
                      </button>
                    </td>
                    <td className="px-4 py-4 whitespace-nowrap">
                      <p className="font-semibold text-[#2C2C2C]">{c.name || "Tanpa Nama"}</p>
                      <div className="flex flex-col gap-1 mt-1">
                        <div className="flex items-center gap-1.5 text-sm text-gray-500">
                          <Mail size={13} />
                          <span>{c.email}</span>
                        </div>
                        {c.phone && (
                          <div className="flex items-center gap-1.5 text-sm text-gray-500">
                            <Phone size={13} />
                            <span>{c.phone}</span>
                          </div>
                        )}
                      </div>
                    </td>
                    <td className="px-4 py-4">
                      {c.notes ? (
                        <p className="text-sm text-gray-600 line-clamp-2">{c.notes}</p>
                      ) : (
                        <span className="text-xs text-gray-400 italic">Tidak ada catatan</span>
                      )}
                    </td>
                    <td className="px-4 py-4 whitespace-nowrap text-sm text-gray-500">
                      {new Date(c.created_at).toLocaleDateString("id-ID", {
                        year: "numeric", month: "short", day: "numeric",
                      })}
                    </td>
                    <td className="px-4 py-4 whitespace-nowrap text-right">
                      <div className="flex items-center justify-end gap-1">
                        {/* Edit */}
                        <button
                          onClick={() => openEditModal(c)}
                          className="p-2 text-blue-500 hover:bg-blue-50 rounded-lg transition-colors"
                          title="Edit Data"
                        >
                          <Edit size={17} />
                        </button>
                        {/* WhatsApp */}
                        <button
                          onClick={() => openWhatsApp(c)}
                          className="p-2 text-[#25D366] hover:bg-green-50 rounded-lg transition-colors"
                          title="Kirim WhatsApp"
                        >
                          <MessageCircle size={17} />
                        </button>
                        {/* Promo Email */}
                        <button
                          onClick={() => openPromoModal(c)}
                          className="p-2 text-purple-500 hover:bg-purple-50 rounded-lg transition-colors"
                          title="Kirim Email Promo"
                        >
                          <Send size={17} />
                        </button>
                        {/* Delete */}
                        <button
                          onClick={() => handleDelete(c)}
                          className="p-2 text-red-400 hover:bg-red-50 rounded-lg transition-colors"
                          title="Hapus Pelanggan"
                        >
                          <Trash2 size={17} />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Edit Modal */}
      {editingCustomer && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-2xl p-6 w-full max-w-md shadow-xl">
            <h3 className="text-xl font-serif font-bold text-[#1C1C1E] mb-4">Edit Data Pelanggan</h3>
            <form onSubmit={handleEditSubmit} className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Nama</label>
                <input type="text" value={editForm.name} onChange={(e) => setEditForm({ ...editForm, name: e.target.value })}
                  className="w-full px-4 py-2 rounded-lg border border-gray-200 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500" />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">No. Telepon / WhatsApp</label>
                <input type="text" value={editForm.phone} onChange={(e) => setEditForm({ ...editForm, phone: e.target.value })}
                  className="w-full px-4 py-2 rounded-lg border border-gray-200 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500"
                  placeholder="08xxxxxxxxxx" />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Catatan</label>
                <textarea value={editForm.notes} onChange={(e) => setEditForm({ ...editForm, notes: e.target.value })}
                  rows={3} className="w-full px-4 py-2 rounded-lg border border-gray-200 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 resize-none"
                  placeholder="Preferensi layanan, riwayat alergi, dsb." />
              </div>
              <div className="flex gap-3 justify-end pt-4">
                <button type="button" onClick={() => setEditingCustomer(null)}
                  className="px-4 py-2 text-gray-600 hover:bg-gray-100 rounded-lg font-medium transition-colors">Batal</button>
                <button type="submit" disabled={submitting}
                  className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-50 font-medium transition-colors">
                  {submitting ? "Menyimpan..." : "Simpan Perubahan"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Promo Email Modal */}
      {promoCustomer && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-2xl p-6 w-full max-w-lg shadow-xl">
            <div className="flex items-center gap-3 mb-4">
              <div className="w-10 h-10 bg-purple-50 rounded-full flex items-center justify-center text-purple-600">
                <Send size={20} />
              </div>
              <div>
                <h3 className="text-xl font-serif font-bold text-[#1C1C1E]">Kirim Email Promosi</h3>
                <p className="text-sm text-gray-500">Ke: {promoCustomer.email}</p>
              </div>
            </div>
            <form onSubmit={handlePromoSubmit} className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Subjek Email</label>
                <input type="text" value={promoForm.subject} onChange={(e) => setPromoForm({ ...promoForm, subject: e.target.value })}
                  className="w-full px-4 py-2 rounded-lg border border-gray-200 focus:outline-none focus:ring-2 focus:ring-purple-500/20 focus:border-purple-500" required />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Isi Pesan</label>
                <textarea value={promoForm.content} onChange={(e) => setPromoForm({ ...promoForm, content: e.target.value })}
                  rows={6} className="w-full px-4 py-2 rounded-lg border border-gray-200 focus:outline-none focus:ring-2 focus:ring-purple-500/20 focus:border-purple-500 resize-none" required />
                <p className="text-xs text-gray-500 mt-1">Gunakan enter untuk baris baru.</p>
              </div>
              <div className="flex gap-3 justify-end pt-4">
                <button type="button" onClick={() => setPromoCustomer(null)}
                  className="px-4 py-2 text-gray-600 hover:bg-gray-100 rounded-lg font-medium transition-colors">Batal</button>
                <button type="submit" disabled={submitting}
                  className="px-4 py-2 bg-purple-600 text-white rounded-lg hover:bg-purple-700 disabled:opacity-50 font-medium transition-colors flex items-center gap-2">
                  {submitting ? "Mengirim..." : <><Send size={16} /> Kirim Sekarang</>}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
