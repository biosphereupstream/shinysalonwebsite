/**
 * Daftar Hari Libur Nasional & Cuti Bersama Indonesia 2026
 * Source of truth untuk Frontend (serta dicerminkan identik di Rust backend apps/api/src/holidays.rs)
 */

export function toLocalDateString(date: Date): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

export const HOLIDAYS_2026: Record<string, string> = {
  // Hari Libur Nasional
  "2026-01-01": "Tahun Baru 2026",
  "2026-01-16": "Isra Mi'raj Nabi Muhammad SAW",
  "2026-02-17": "Tahun Baru Imlek 2577",
  "2026-03-19": "Hari Suci Nyepi",
  "2026-03-21": "Hari Raya Idul Fitri 1447 H",
  "2026-03-22": "Hari Raya Idul Fitri 1447 H",
  "2026-04-03": "Wafat Yesus Kristus",
  "2026-04-05": "Kebangkitan Yesus Kristus (Paskah)",
  "2026-05-01": "Hari Buruh Internasional",
  "2026-05-14": "Kenaikan Yesus Kristus",
  "2026-05-27": "Hari Raya Idul Adha 1447 H",
  "2026-05-31": "Hari Raya Waisak 2570 BE",
  "2026-06-01": "Hari Lahir Pancasila",
  "2026-06-16": "Tahun Baru Islam 1448 H",
  "2026-08-17": "Hari Proklamasi Kemerdekaan RI",
  "2026-08-25": "Maulid Nabi Muhammad SAW",
  "2026-12-25": "Hari Raya Natal",

  // Cuti Bersama
  "2026-02-16": "Cuti Bersama Imlek",
  "2026-03-18": "Cuti Bersama Nyepi",
  "2026-03-20": "Cuti Bersama Idul Fitri",
  "2026-03-23": "Cuti Bersama Idul Fitri",
  "2026-03-24": "Cuti Bersama Idul Fitri",
  "2026-05-15": "Cuti Bersama Kenaikan Yesus Kristus",
  "2026-05-28": "Cuti Bersama Idul Adha",
  "2026-12-24": "Cuti Bersama Natal",
};

export function isPublicHoliday(dateStr: string): boolean {
  return dateStr in HOLIDAYS_2026;
}

export function getHolidayName(dateStr: string): string | null {
  return HOLIDAYS_2026[dateStr] ?? null;
}

/**
 * Kamis (4), Sabtu (6), Tanggal Merah = Libur.
 * Minggu (0) buka mulai 13:00 - 19:00.
 */
export function isSlotClosed(dateStr: string, timeStr: string): boolean {
  const date = new Date(dateStr + "T12:00:00");
  const day = date.getDay();

  if (day === 4 || day === 6) return true;
  if (isPublicHoliday(dateStr)) return true;

  if (day === 0) {
    const hour = parseInt(timeStr.split(":")[0], 10);
    if (hour < 13) return true;
  }

  return false;
}

export function isDayClosed(dateStr: string): boolean {
  const date = new Date(dateStr + "T12:00:00");
  const day = date.getDay();

  if (day === 4 || day === 6) return true;
  if (isPublicHoliday(dateStr)) return true;

  return false;
}
