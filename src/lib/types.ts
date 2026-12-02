export type Settings = {
  id: number;
  business_name: string;
  tagline: string;
  about: string | null;
  address: string | null;
  neighborhood: string | null;
  city: string | null;
  state: string | null;
  postal_code: string | null;
  maps_url: string | null;
  maps_embed_url: string | null;
  phone: string | null;
  whatsapp: string | null;
  whatsapp_message: string;
  email: string | null;
  instagram: string | null;
  timezone: string;
  slot_interval_minutes: number;
  min_notice_minutes: number;
  booking_window_days: number;
  cancel_notice_minutes: number;
  max_active_per_client: number;
  booking_enabled: boolean;
  hero_image_url: string | null;
  logo_url: string | null;
  seo_description: string | null;
  updated_at: string;
};

export type Service = {
  id: string;
  name: string;
  description: string | null;
  category: string | null;
  duration_minutes: number;
  price: number | null;
  is_featured: boolean;
  active: boolean;
  sort_order: number;
};

export type ProfessionalService = {
  service_id: string;
  price: number | null;
  duration_minutes: number | null;
  services?: Service;
};

export type ScheduleDay = {
  weekday: number;
  is_working: boolean;
  start_time: string | null;
  end_time: string | null;
  break_start: string | null;
  break_end: string | null;
};

export type Professional = {
  id: string;
  name: string;
  slug: string;
  photo_url: string | null;
  photo_path: string | null;
  role_title: string | null;
  bio: string | null;
  specialties: string[];
  instagram: string | null;
  is_available: boolean;
  sort_order: number;
  professional_services?: ProfessionalService[];
  professional_schedules?: ScheduleDay[];
};

export type BusinessHour = {
  weekday: number;
  is_open: boolean;
  open_time: string | null;
  close_time: string | null;
  break_start: string | null;
  break_end: string | null;
};

export type GalleryPhoto = {
  id: string;
  title: string | null;
  category: string;
  image_url: string;
  image_path: string | null;
  before_image_url: string | null;
  before_image_path: string | null;
  professional_id: string | null;
  is_demo: boolean;
  published: boolean;
  sort_order: number;
};

export type Review = {
  id: string;
  author_name: string;
  rating: number;
  comment: string;
  source: string | null;
  review_date: string | null;
  published: boolean;
};

export type AppointmentStatus = "confirmed" | "completed" | "cancelled" | "no_show";

export type Appointment = {
  id: string;
  professional_id: string;
  service_id: string;
  client_id: string;
  starts_at: string;
  ends_at: string;
  status: AppointmentStatus;
  price: number | null;
  notes: string | null;
  source: "site" | "admin";
  created_at: string;
  professionals?: { id: string; name: string } | null;
  services?: { id: string; name: string } | null;
  clients?: { id: string; name: string; whatsapp: string } | null;
};

export type Client = {
  id: string;
  name: string;
  whatsapp: string;
  notes: string | null;
  created_at: string;
  appointments?: { count: number }[];
};

export type BlockedTime = {
  id: string;
  professional_id: string | null;
  starts_at: string;
  ends_at: string;
  reason: string | null;
  professionals?: { name: string } | null;
};

export type Slot = { slot_start: string; slot_end: string; slot_label: string };

export type PublicAppointment = {
  id: string;
  token: string;
  status: AppointmentStatus;
  starts_at: string;
  ends_at: string;
  price: number | null;
  notes: string | null;
  service: { id: string; name: string };
  professional: { id: string; name: string; photo_url: string | null };
  client: { name: string; whatsapp_masked: string };
  can_change: boolean;
  timezone: string;
};
