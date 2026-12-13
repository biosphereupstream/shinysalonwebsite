import { Mail, MessageSquare } from "lucide-react";
import { ContactActions } from "@/components/admin/ContactActions";
import { fetchAdminContacts } from "@/app/admin/actions";

type Contact = {
  id: string; name: string; email: string;
  message: string; created_at: string;
};

export default async function ContactsTab() {
  const { success, data, error } = await fetchAdminContacts();

  if (error) {
    return (
      <div className="p-8 text-center text-red-500 bg-red-50 rounded-2xl border border-red-100">
        <h2 className="text-lg font-bold mb-2">Akses Ditolak</h2>
        <p>{error}</p>
      </div>
    );
  }

  const contacts: Contact[] = (data ?? []) as Contact[];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-serif text-[#2C2C2C] font-bold">Pesan Kontak</h1>
        <p className="text-gray-500 font-sans mt-1">Daftar pesan dari form Hubungi Kami</p>
      </div>

      <div className="bg-white rounded-2xl border border-gray-100 shadow-sm overflow-hidden">
        {contacts.length === 0 ? (
          <div className="py-16 text-center">
            <MessageSquare size={40} className="mx-auto text-gray-300 mb-3" />
            <p className="text-gray-400 font-sans">Belum ada pesan masuk</p>
          </div>
        ) : (
          <div className="divide-y divide-gray-100">
            {contacts.map((c) => (
              <div key={c.id} className="p-6 hover:bg-[#FAFAFA] transition-colors flex flex-col md:flex-row gap-6">
                <div className="md:w-64 shrink-0">
                  <p className="font-sans font-semibold text-[#2C2C2C]">{c.name}</p>
                  <p className="text-sm text-gray-500 font-sans flex items-center gap-1.5 mt-1">
                    <Mail size={13} />
                    <a href={`mailto:${c.email}`} className="hover:text-[#D4AF37] hover:underline">
                      {c.email}
                    </a>
                  </p>
                  <p className="text-xs text-gray-400 font-sans mt-2">
                    {new Date(c.created_at).toLocaleDateString('id-ID', {
                      weekday: 'long', year: 'numeric', month: 'long', day: 'numeric',
                      hour: '2-digit', minute: '2-digit'
                    })}
                  </p>
                </div>
                <div className="flex-1 bg-gray-50 rounded-xl p-4 border border-gray-100 flex flex-col justify-between">
                  <p className="text-gray-700 font-sans text-sm whitespace-pre-wrap">{c.message}</p>
                  <div className="flex justify-end mt-4">
                    <ContactActions contact={c} />
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
