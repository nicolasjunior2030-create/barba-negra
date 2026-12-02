import type { Metadata } from "next";
import { getProfessionals, getServices, getSettings } from "@/lib/data";
import { BookingWizard } from "@/components/booking/BookingWizard";
import { PageHero } from "../PageHero";

export const metadata: Metadata = {
  title: "Agendar horário",
  description: "Agende online seu horário na Barbearia Barba Negra: escolha serviço, profissional, data e horário.",
};

type Props = { searchParams: Promise<{ servico?: string; profissional?: string }> };

export default async function BookingPage({ searchParams }: Props) {
  const [sp, services, professionals, settings] = await Promise.all([searchParams, getServices(), getProfessionals(), getSettings()]);
  return (
    <>
      <PageHero eyebrow="Agendamento online" title="Reserve seu" highlight="horário" />
      <section className="pb-28">
        <div className="mx-auto max-w-7xl px-5 sm:px-8">
          {settings.booking_enabled ? (
            <BookingWizard
              services={services}
              professionals={professionals}
              timezone={settings.timezone}
              windowDays={settings.booking_window_days}
              initialService={sp.servico}
              initialProfessional={sp.profissional}
            />
          ) : (
            <div className="card p-10 text-center">
              <p className="font-display text-2xl">Agendamento online pausado</p>
              <p className="mt-3 text-ash">No momento, os agendamentos estão sendo feitos diretamente com a barbearia.</p>
            </div>
          )}
        </div>
      </section>
    </>
  );
}
