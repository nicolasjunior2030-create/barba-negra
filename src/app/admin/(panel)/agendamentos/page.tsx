import { getProfessionals, getServices, getSettings } from "@/lib/data";
import { AppointmentsAdmin } from "@/components/admin/AppointmentsAdmin";

export const metadata = { title: "Agendamentos" };

export default async function Page() {
  const [settings, services, professionals] = await Promise.all([getSettings(), getServices(), getProfessionals()]);
  return <AppointmentsAdmin timezone={settings.timezone} windowDays={settings.booking_window_days} services={services} professionals={professionals} />;
}
