export function formatWhatsappNumber(raw: string): string {
  const digits = (raw || "").replace(/\D/g, "");
  if (digits.startsWith("0")) return "62" + digits.slice(1);
  return digits;
}

export function buildBookingConfirmationUrl(params: {
  adminWhatsapp?: string;
  name: string;
  services: string[];
  stylist: string;
  date: string;
  time: string;
  phone: string;
  email: string;
}): string {
  const adminPhone = formatWhatsappNumber(params.adminWhatsapp || "085811467467");
  const text = encodeURIComponent(
    `Halo Shiny Salon, saya ingin konfirmasi booking:\n\n` +
      `*Nama:* ${params.name}\n` +
      `*Layanan:* ${params.services.join(", ")}\n` +
      `*Stylist:* ${params.stylist}\n` +
      `*Tanggal:* ${params.date}\n` +
      `*Jam:* ${params.time}\n` +
      `*No. HP:* ${params.phone}\n` +
      `*Email:* ${params.email}\n\nTerima kasih!`
  );
  return `https://wa.me/${adminPhone}?text=${text}`;
}

export function buildStatusUpdateCustomerUrl(params: {
  customerPhone: string;
  customerName: string;
  service: string;
  date: string;
  time: string;
  status: string;
}): string | null {
  const phone = formatWhatsappNumber(params.customerPhone);
  if (!phone) return null;

  let statusText = "MENUNGGU (Pending)";
  if (params.status === "confirmed") statusText = "DIKONFIRMASI";
  else if (params.status === "completed") statusText = "SELESAI";
  else if (params.status === "cancelled") statusText = "DIBATALKAN";

  const text = encodeURIComponent(
    `Halo ${params.customerName},\n\nStatus booking Anda untuk layanan *${params.service}* pada tanggal *${params.date}* jam *${params.time}* telah diubah menjadi: *${statusText}*.\n\nTerima kasih dari Shiny Salon.`
  );
  return `https://wa.me/${phone}?text=${text}`;
}
