"use client";

import React, { useState, useEffect } from "react";
import { Settings, Shield, Mail, Trash2, Plus } from "lucide-react";
import { getAdminEmails, addAdminEmail, removeAdminEmail } from "@/app/actions/admin";

export default function SettingsTab() {
  const [emails, setEmails] = useState<{id: string, email: string}[]>([]);
  const [loading, setLoading] = useState(true);
  const [newEmail, setNewEmail] = useState("");
  const [adding, setAdding] = useState(false);

  useEffect(() => {
    fetchEmails();
  }, []);

  const fetchEmails = async () => {
    setLoading(true);
    const { success, emails, error } = await getAdminEmails();
    if (success && emails) {
      setEmails(emails);
    } else if (error) {
      console.error("Failed to fetch admin emails:", error);
    }
    setLoading(false);
  };

  const handleAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newEmail || !newEmail.includes("@")) return;
    
    setAdding(true);
    const { success, error } = await addAdminEmail(newEmail);
    if (success) {
      setNewEmail("");
      await fetchEmails();
    } else {
      alert("Failed to add email: " + error);
    }
    setAdding(false);
  };

  const handleDelete = async (id: string, email: string) => {
    if (!confirm(`Are you sure you want to remove ${email} from admins?`)) return;

    const { success, error } = await removeAdminEmail(id);
    if (success) {
      await fetchEmails();
    } else {
      alert("Failed to remove email: " + error);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-serif text-[#1C1C1E] font-bold">Pengaturan Sistem</h2>
          <p className="text-gray-500 font-sans mt-1">Konfigurasi admin dan keamanan sistem.</p>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="bg-white p-6 rounded-2xl shadow-sm border border-gray-100">
          <div className="flex items-center gap-4 mb-4">
            <div className="w-12 h-12 bg-blue-50 rounded-xl flex items-center justify-center text-blue-600">
              <Shield size={24} />
            </div>
            <div>
              <h3 className="text-lg font-bold text-gray-900">Hak Akses & Keamanan</h3>
              <p className="text-sm text-gray-500">Info tingkat akses Anda</p>
            </div>
          </div>
          <div className="space-y-3">
            <div className="flex justify-between items-center p-3 bg-gray-50 rounded-lg">
              <span className="text-sm font-medium text-gray-700">Role Saat Ini</span>
              <span className="px-2 py-1 bg-green-100 text-green-700 text-xs font-bold rounded">Administrator</span>
            </div>
            <div className="flex justify-between items-center p-3 bg-gray-50 rounded-lg">
              <span className="text-sm font-medium text-gray-700">Otentikasi &amp; Engine</span>
              <span className="text-sm text-gray-600">Neon Auth + Rust Axum API</span>
            </div>
          </div>
        </div>

        <div className="bg-white p-6 rounded-2xl shadow-sm border border-gray-100">
          <div className="flex items-center gap-4 mb-4">
            <div className="w-12 h-12 bg-purple-50 rounded-xl flex items-center justify-center text-purple-600">
              <Mail size={24} />
            </div>
            <div>
              <h3 className="text-lg font-bold text-gray-900">Daftar Admin</h3>
              <p className="text-sm text-gray-500">Kelola akses email admin</p>
            </div>
          </div>
          
          <div className="space-y-4">
            <form onSubmit={handleAdd} className="flex gap-2">
              <input 
                type="email" 
                value={newEmail}
                onChange={(e) => setNewEmail(e.target.value)}
                placeholder="Tambah email baru..."
                className="flex-1 px-3 py-2 border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-purple-500/20 focus:border-purple-500 text-sm"
                required
              />
              <button 
                type="submit" 
                disabled={adding || !newEmail}
                className="px-4 py-2 bg-purple-600 text-white rounded-lg hover:bg-purple-700 disabled:opacity-50 text-sm font-medium flex items-center gap-1"
              >
                {adding ? "Menambahkan..." : <><Plus size={16} /> Tambah</>}
              </button>
            </form>

            {loading ? (
              <p className="text-sm text-gray-500 text-center py-4">Memuat daftar admin...</p>
            ) : (
              <ul className="divide-y divide-gray-100 border border-gray-100 rounded-lg overflow-hidden">
                {emails.map((item) => (
                  <li key={item.id} className="flex items-center justify-between p-3 bg-gray-50 hover:bg-white transition-colors">
                    <span className="text-sm text-gray-700 font-medium">{item.email}</span>
                    <button 
                      onClick={() => handleDelete(item.id, item.email)}
                      className="text-red-400 hover:text-red-600 p-1"
                      title="Hapus Admin"
                    >
                      <Trash2 size={16} />
                    </button>
                  </li>
                ))}
                {emails.length === 0 && (
                  <li className="p-4 text-center text-sm text-gray-500">Belum ada admin yang ditambahkan di database.</li>
                )}
              </ul>
            )}

            <div className="p-3 bg-blue-50 border border-blue-100 rounded-lg mt-2">
              <p className="text-xs text-blue-700">
                Email yang terdaftar di environment <code className="bg-white/50 px-1 py-0.5 rounded font-mono">ADMIN_EMAILS</code> selalu memiliki akses super-admin.
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
