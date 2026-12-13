"use client";

import { useState, useTransition } from "react";
import { BookingStatusUpdater } from "@/components/admin/BookingStatusUpdater";
import { BookingActions } from "@/components/admin/BookingActions";
import { Calendar, Clock, Paperclip, Phone, Mail, Trash2, Loader2 } from "lucide-react";
import { deleteBookings } from "@/app/admin/actions";
import { useRouter } from "next/navigation";

const STATUS_COLORS: Record<string, string> = {
  pending: "bg-yellow-100 text-yellow-800 border-yellow-200",
  confirmed: "bg-green-100 text-green-800 border-green-200",
  completed: "bg-blue-100 text-blue-800 border-blue-200",
  cancelled: "bg-red-100 text-red-700 border-red-200",
};

const labels: Record<string, string> = {
  all: "Semua", pending: "Menunggu", confirmed: "Dikonfirmasi",
  completed: "Selesai", cancelled: "Dibatalkan",
};

export function BookingsTableClient({ bookings }: { bookings: any[] }) {
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const [isDeleting, startDeleteTransition] = useTransition();
  const router = useRouter();

  const toggleSelectAll = () => {
    if (selectedIds.size === bookings.length) {
      setSelectedIds(new Set());
    } else {
      setSelectedIds(new Set(bookings.map((b) => b.id)));
    }
  };

  const toggleSelect = (id: string) => {
    const newSelected = new Set(selectedIds);
    if (newSelected.has(id)) {
      newSelected.delete(id);
    } else {
      newSelected.add(id);
    }
    setSelectedIds(newSelected);
  };

  const handleDeleteSelected = () => {
    if (selectedIds.size === 0) return;
    if (confirm(`Apakah Anda yakin ingin menghapus ${selectedIds.size} appointment?`)) {
      startDeleteTransition(async () => {
        try {
          await deleteBookings(Array.from(selectedIds));
          setSelectedIds(new Set());
          router.refresh();
        } catch (err) {
          console.error(err);
          alert("Gagal menghapus appointments");
        }
      });
    }
  };

  if (bookings.length === 0) {
    return (
      <div className="bg-white rounded-2xl border border-gray-100 shadow-sm overflow-hidden py-16 text-center">
        <Calendar size={40} className="mx-auto text-gray-300 mb-3" />
        <p className="text-gray-400 font-sans">Tidak ada appointment ditemukan</p>
      </div>
    );
  }

  return (
    <div className="bg-white rounded-2xl border border-gray-100 shadow-sm overflow-hidden">
      {selectedIds.size > 0 && (
        <div className="bg-red-50 px-5 py-3 flex items-center justify-between border-b border-red-100">
          <span className="text-sm text-red-800 font-medium">
            {selectedIds.size} terpilih
          </span>
          <button
            onClick={handleDeleteSelected}
            disabled={isDeleting}
            className="flex items-center gap-2 text-sm bg-red-600 text-white px-3 py-1.5 rounded-lg hover:bg-red-700 transition-colors disabled:opacity-50"
          >
            {isDeleting ? <Loader2 size={14} className="animate-spin" /> : <Trash2 size={14} />}
            Hapus Terpilih
          </button>
        </div>
      )}
      <div className="overflow-x-auto">
        <table className="w-full text-sm">
          <thead>
            <tr className="bg-gray-50 text-gray-500 text-xs uppercase tracking-wider">
              <th className="px-5 py-3.5 text-left font-sans font-medium w-10">
                <input
                  type="checkbox"
                  className="rounded border-gray-300 text-red-600 focus:ring-red-500"
                  checked={selectedIds.size === bookings.length && bookings.length > 0}
                  onChange={toggleSelectAll}
                />
              </th>
              <th className="px-5 py-3.5 text-left font-sans font-medium">Pelanggan</th>
              <th className="px-5 py-3.5 text-left font-sans font-medium">Layanan</th>
              <th className="px-5 py-3.5 text-left font-sans font-medium">Jadwal</th>
              <th className="px-5 py-3.5 text-left font-sans font-medium">Stylist</th>
              <th className="px-5 py-3.5 text-left font-sans font-medium">Status</th>
              <th className="px-5 py-3.5 text-left font-sans font-medium">Ubah Status</th>
              <th className="px-5 py-3.5 text-left font-sans font-medium">Aksi</th>
              <th className="px-5 py-3.5 text-left font-sans font-medium">Lampiran</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-50">
            {bookings.map((b) => (
              <tr key={b.id} className="hover:bg-[#FAFAFA] transition-colors">
                <td className="px-5 py-4">
                  <input
                    type="checkbox"
                    className="rounded border-gray-300 text-red-600 focus:ring-red-500"
                    checked={selectedIds.has(b.id)}
                    onChange={() => toggleSelect(b.id)}
                  />
                </td>
                <td className="px-5 py-4">
                  <p className="font-sans font-semibold text-[#2C2C2C]">{b.name}</p>
                  <p className="text-xs text-gray-400 flex items-center gap-1 mt-0.5">
                    <Mail size={11} /> {b.email}
                  </p>
                  {(b.phone || b.phone_number) && (
                    <p className="text-xs text-gray-400 flex items-center gap-1">
                      <Phone size={11} /> {b.phone || b.phone_number}
                    </p>
                  )}
                </td>
                <td className="px-5 py-4 max-w-[180px]">
                  <p className="text-gray-700 font-sans leading-snug">{b.service_id}</p>
                </td>
                <td className="px-5 py-4">
                  <p className="flex items-center gap-1.5 text-gray-700 font-sans">
                    <Calendar size={13} className="text-[#D4AF37]" /> {b.date}
                  </p>
                  <p className="flex items-center gap-1.5 text-gray-500 text-xs font-sans mt-1">
                    <Clock size={13} className="text-[#D4AF37]" /> {b.time}
                  </p>
                </td>
                <td className="px-5 py-4 text-gray-600 font-sans">{b.stylist ?? "—"}</td>
                <td className="px-5 py-4">
                  <span className={`px-2.5 py-1 rounded-full text-xs font-medium border ${STATUS_COLORS[b.status] ?? "bg-gray-100 text-gray-600 border-gray-200"}`}>
                    {labels[b.status] ?? b.status}
                  </span>
                </td>
                <td className="px-5 py-4">
                  <BookingStatusUpdater booking={b} />
                </td>
                <td className="px-5 py-4">
                  <BookingActions booking={b} />
                </td>
                <td className="px-5 py-4">
                  {b.attachment_url ? (
                    <a href={b.attachment_url} target="_blank" rel="noopener noreferrer"
                      className="flex items-center gap-1.5 text-[#D4AF37] hover:underline text-xs font-sans">
                      <Paperclip size={13} /> Lihat
                    </a>
                  ) : (
                    <span className="text-gray-300 text-xs font-sans">—</span>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
