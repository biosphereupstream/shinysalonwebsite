import { fetchAdminBookings } from "@/app/admin/actions";
import { BookingsTableClient } from "@/components/admin/BookingsTableClient";

export default async function BookingsTab({
  searchParams,
}: {
  searchParams: { status?: string; q?: string };
}) {
  const filterStatus = searchParams.status ?? "all";
  const query = searchParams.q ?? "";

  const { success, data, error } = await fetchAdminBookings(filterStatus);

  if (error) {
    return (
      <div className="p-8 text-center text-red-500 bg-red-50 rounded-2xl border border-red-100">
        <h2 className="text-lg font-bold mb-2">Akses Ditolak</h2>
        <p>{error}</p>
      </div>
    );
  }

  let bookings = data ?? [];

  if (query) {
    const q = query.toLowerCase();
    bookings = bookings.filter(
      (b: any) => b.name?.toLowerCase().includes(q) || b.service_id?.toLowerCase().includes(q) || b.email?.toLowerCase().includes(q)
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
        <div>
          <h2 className="text-2xl font-serif text-[#2C2C2C] font-bold">Manajemen Appointment</h2>
          <p className="text-gray-500 font-sans mt-1">Kelola semua janji temu pelanggan di sini.</p>
        </div>
      </div>

      <div className="flex flex-col md:flex-row justify-between items-center gap-4 bg-white p-4 rounded-xl shadow-sm border border-gray-100">
        <form className="w-full md:w-auto relative" action="/admin">
          <input type="hidden" name="tab" value="bookings" />
          {filterStatus !== "all" && <input type="hidden" name="status" value={filterStatus} />}
          <input
            name="q"
            defaultValue={query}
            placeholder="Cari nama, email, layanan..."
            className="w-full md:w-72 font-sans border border-gray-200 rounded-full pl-10 pr-4 py-2 text-sm focus:outline-none focus:border-[#D4AF37] focus:ring-1 focus:ring-[#D4AF37] transition-all"
          />
          <svg className="w-4 h-4 text-gray-400 absolute left-3.5 top-2.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
          </svg>
        </form>

        <div className="flex gap-2 overflow-x-auto w-full md:w-auto pb-1 md:pb-0">
          {[
            { id: "all", label: "Semua" },
            { id: "pending", label: "Menunggu" },
            { id: "confirmed", label: "Dikonfirmasi" },
            { id: "completed", label: "Selesai" },
            { id: "cancelled", label: "Dibatalkan" },
          ].map((s) => (
            <a
              key={s.id}
              href={`/admin?tab=bookings&status=${s.id}${query ? `&q=${query}` : ""}`}
              className={`px-4 py-1.5 rounded-full text-sm font-sans font-medium whitespace-nowrap transition-colors ${
                filterStatus === s.id
                  ? "bg-[#2C2C2C] text-white"
                  : "bg-gray-100 text-gray-600 hover:bg-gray-200"
              }`}
            >
              {s.label}
            </a>
          ))}
        </div>
      </div>

      <BookingsTableClient bookings={bookings} />
    </div>
  );
}
