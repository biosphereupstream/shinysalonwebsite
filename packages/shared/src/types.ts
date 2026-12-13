export interface ServiceItem {
  id: string;
  category: string;
  name: string;
  price_from: number;
  price_to: number | null;
  description: string | null;
  duration_minutes: number | null;
  duration_minutes_to: number | null;
  is_active: boolean;
  created_at?: string;
}

export interface BookingItem {
  id: string;
  service_id: string;
  date: string;
  time: string;
  name: string;
  email: string;
  phone: string;
  status: "pending" | "confirmed" | "completed" | "cancelled" | string;
  user_id: string | null;
  stylist: string | null;
  attachment_url: string | null;
  attachment_key: string | null;
  created_at: string;
}

export interface BookedSlot {
  date: string;
  time: string;
  service?: string;
}

export interface SiteContentItem {
  id: string;
  section: string;
  type: string;
  value: string;
  updated_at?: string;
}

export interface GalleryItem {
  id: string;
  category: string;
  image_url: string;
  storage_path: string | null;
  created_at: string;
}

export interface ContactSubmission {
  id: string;
  name: string;
  email: string;
  message: string;
  created_at: string;
}

export interface CustomerProfile {
  id: string;
  email: string;
  name: string | null;
  phone: string | null;
  notes: string | null;
  created_at: string;
}

export interface AdminUserItem {
  id: string;
  email: string;
  created_at: string;
}

export interface DashboardPayload {
  bookings: BookingItem[];
  contacts: ContactSubmission[];
  services: Pick<ServiceItem, "id" | "is_active">[];
}
