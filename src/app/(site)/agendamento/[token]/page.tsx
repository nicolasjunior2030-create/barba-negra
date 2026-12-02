import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { createSupabasePublicClient } from "@/lib/supabase/server";
import { getSettings } from "@/lib/data";
import { ManageAppointment } from "@/components/booking/ManageAppointment";
import type { PublicAppointment } from "@/lib/types";

export const metadata: Metadata = { title: "Meu agendamento", robots: { index: false, follow: false } };

type Props = { params: Promise<{ token: string }> };

export default async function ManagePage({ params }: Props) {
  const { token } = await params;
  if (!/^[0-9a-f-]{36}$/i.test(token)) notFound();
  const supabase = createSupabasePublicClient();
  const [{ data, error }, settings] = await Promise.all([
    supabase.rpc("get_appointment_by_token", { p_token: token }),
    getSettings(),
  ]);
  if (error || !data) notFound();
  const a = data as PublicAppointment;
  return (
    <section className="px-5 pb-28 pt-32 sm:pt-40">
      <ManageAppointment initial={a} windowDays={settings.booking_window_days} serviceId={a.service.id} />
    </section>
  );
}
