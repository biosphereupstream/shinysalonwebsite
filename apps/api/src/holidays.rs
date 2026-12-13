use chrono::{Datelike, NaiveDate, Weekday};

/// Indonesian Public Holidays & Cuti Bersama 2026 (SKB 3 Menteri)
/// Mirrors packages/shared/src/holidays.ts as the authoritative backend enforcement layer.
pub fn get_holiday_name(date_str: &str) -> Option<&'static str> {
    match date_str {
        // Hari Libur Nasional
        "2026-01-01" => Some("Tahun Baru 2026"),
        "2026-01-16" => Some("Isra Mi'raj Nabi Muhammad SAW"),
        "2026-02-17" => Some("Tahun Baru Imlek 2577"),
        "2026-03-19" => Some("Hari Suci Nyepi"),
        "2026-03-21" => Some("Hari Raya Idul Fitri 1447 H"),
        "2026-03-22" => Some("Hari Raya Idul Fitri 1447 H"),
        "2026-04-03" => Some("Wafat Yesus Kristus"),
        "2026-04-05" => Some("Kebangkitan Yesus Kristus (Paskah)"),
        "2026-05-01" => Some("Hari Buruh Internasional"),
        "2026-05-14" => Some("Kenaikan Yesus Kristus"),
        "2026-05-27" => Some("Hari Raya Idul Adha 1447 H"),
        "2026-05-31" => Some("Hari Raya Waisak 2570 BE"),
        "2026-06-01" => Some("Hari Lahir Pancasila"),
        "2026-06-16" => Some("Tahun Baru Islam 1448 H"),
        "2026-08-17" => Some("Hari Proklamasi Kemerdekaan RI"),
        "2026-08-25" => Some("Maulid Nabi Muhammad SAW"),
        "2026-12-25" => Some("Hari Raya Natal"),

        // Cuti Bersama
        "2026-02-16" => Some("Cuti Bersama Imlek"),
        "2026-03-18" => Some("Cuti Bersama Nyepi"),
        "2026-03-20" => Some("Cuti Bersama Idul Fitri"),
        "2026-03-23" => Some("Cuti Bersama Idul Fitri"),
        "2026-03-24" => Some("Cuti Bersama Idul Fitri"),
        "2026-05-15" => Some("Cuti Bersama Kenaikan Yesus Kristus"),
        "2026-05-28" => Some("Cuti Bersama Idul Adha"),
        "2026-12-24" => Some("Cuti Bersama Natal"),
        _ => None,
    }
}

/// Strictly blocks Thursdays (Kamis), Saturdays (Sabtu), Indonesian Public Holidays,
/// and Sunday mornings before 13:00 (Minggu buka 13:00 - 19:00).
pub fn is_slot_closed(date_str: &str, time_str: &str) -> Result<bool, String> {
    let date = NaiveDate::parse_from_str(date_str, "%Y-%m-%d")
        .map_err(|_| "Format tanggal tidak valid (gunakan YYYY-MM-DD)".to_string())?;

    if get_holiday_name(date_str).is_some() {
        return Ok(true);
    }

    match date.weekday() {
        Weekday::Thu | Weekday::Sat => return Ok(true),
        Weekday::Sun => {
            let hour: u32 = time_str
                .split(':')
                .next()
                .and_then(|h| h.parse().ok())
                .ok_or_else(|| "Format jam tidak valid (gunakan HH:MM)".to_string())?;
            if hour < 13 {
                return Ok(true);
            }
        }
        _ => {}
    }

    Ok(false)
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn blocks_thursday_saturday_and_holidays() {
        // 2026-12-17 is Thursday
        assert!(is_slot_closed("2026-12-17", "10:00").unwrap());
        // 2026-12-19 is Saturday
        assert!(is_slot_closed("2026-12-19", "14:00").unwrap());
        // 2026-12-25 is Christmas
        assert!(is_slot_closed("2026-12-25", "11:00").unwrap());
        // 2026-12-20 is Sunday: closed at 11:00, open at 13:00
        assert!(is_slot_closed("2026-12-20", "11:00").unwrap());
        assert!(!is_slot_closed("2026-12-20", "13:00").unwrap());
        // 2026-12-18 is Friday: open
        assert!(!is_slot_closed("2026-12-18", "10:00").unwrap());
    }
}
