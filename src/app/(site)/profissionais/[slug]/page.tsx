import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, CalendarClock, Clock } from "lucide-react";
import { InstagramIcon as Instagram } from "@/components/ui/InstagramIcon";
import { getProfessionalBySlug } from "@/lib/data";
import { Avatar } from "@/components/site/ProfessionalCard";
import { Button } from "@/components/ui/Button";
import { Reveal, Stagger, StaggerItem } from "@/components/ui/Reveal";
import { WEEKDAYS, formatDuration, formatPrice } from "@/lib/format";

type Props = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const p = await getProfessionalBySlug((await params).slug);
  if (!p) return { title: "Profissional não encontrado" };
  return {
    title: p.name,
    description: p.bio?.slice(0, 160) ?? `Agende com ${p.name} na Barbearia Barba Negra.`,
    openGraph: p.photo_url ? { images: [p.photo_url] } : undefined,
  };
}

const t = (v: string | null) => v?.slice(0, 5) ?? "";

export default async function ProfessionalPage({ params }: Props) {
  const p = await getProfessionalBySlug((await params).slug);
  if (!p) notFound();
  const services = p.professional_services ?? [];
  const schedule = [1, 2, 3, 4, 5, 6, 0].map((w) => p.professional_schedules?.find((s) => s.weekday === w));

  return (
    <section className="relative overflow-hidden pb-28 pt-32 sm:pt-40">
      <div aria-hidden className="absolute left-0 top-0 -z-10 h-[60vh] w-[60vw] rounded-full bg-gold/[0.07] blur-3xl" />
      <div className="mx-auto max-w-7xl px-5 sm:px-8">
        <Link href="/profissionais" className="inline-flex items-center gap-2 text-sm text-ash hover:text-gold">
          <ArrowLeft className="h-4 w-4" /> Todos os profissionais
        </Link>
        <div className="mt-8 grid gap-12 lg:grid-cols-[.8fr_1.2fr]">
          <Reveal className="relative aspect-[4/5] overflow-hidden rounded-3xl border border-white/10 bg-coal lg:sticky lg:top-28 lg:self-start">
            <Avatar p={p} />
            <div className="absolute inset-0 bg-gradient-to-t from-ink/60 to-transparent" />
          </Reveal>
          <div>
            <Reveal>
              <span
                className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-semibold ${
                  p.is_available ? "border-success/30 bg-success/10 text-success" : "border-white/10 text-ash"
                }`}
              >
                <span className={`h-1.5 w-1.5 rounded-full ${p.is_available ? "bg-success" : "bg-ash"}`} />
                {p.is_available ? "Disponível para agendamento" : "Indisponível no momento"}
              </span>
              {p.role_title && <p className="mt-6 text-xs font-bold uppercase tracking-[0.3em] text-gold">{p.role_title}</p>}
              <h1 className="mt-2 font-display text-5xl font-semibold sm:text-6xl">{p.name}</h1>
              {p.specialties.length > 0 && (
                <ul className="mt-6 flex flex-wrap gap-2">
                  {p.specialties.map((s) => (
                    <li key={s} className="rounded-full border border-gold/25 bg-gold/[0.06] px-3 py-1 text-sm text-gold-light">
                      {s}
                    </li>
                  ))}
                </ul>
              )}
              {p.bio && <p className="mt-8 whitespace-pre-line text-lg leading-relaxed text-bone/75">{p.bio}</p>}
              <div className="mt-8 flex flex-wrap gap-3">
                {p.is_available && (
                  <Button href={`/agendar?profissional=${p.id}`} size="lg">
                    <CalendarClock className="h-5 w-5" /> Agendar com {p.name.split(" ")[0]}
                  </Button>
                )}
                {p.instagram && (
                  <Button href={`https://instagram.com/${p.instagram}`} external variant="outline" size="lg">
                    <Instagram className="h-5 w-5" /> @{p.instagram}
                  </Button>
                )}
              </div>
            </Reveal>

            <Reveal className="mt-14">
              <h2 className="font-display text-2xl">Serviços realizados</h2>
              {services.length ? (
                <Stagger className="mt-5 divide-y divide-white/[0.06] rounded-2xl border border-white/[0.07]">
                  {services.map((ps) => (
                    <StaggerItem key={ps.service_id}>
                      <Link
                        href={`/agendar?profissional=${p.id}&servico=${ps.service_id}`}
                        className="flex items-center justify-between gap-4 p-5 transition hover:bg-white/[0.02]"
                      >
                        <div>
                          <p className="font-semibold">{ps.services?.name}</p>
                          <p className="mt-1 inline-flex items-center gap-1.5 text-xs text-ash">
                            <Clock className="h-3.5 w-3.5" />
                            {formatDuration(ps.duration_minutes ?? ps.services?.duration_minutes ?? 30)}
                          </p>
                        </div>
                        <span className="font-display text-lg text-gold-light">{formatPrice(ps.price ?? ps.services?.price ?? null)}</span>
                      </Link>
                    </StaggerItem>
                  ))}
                </Stagger>
              ) : (
                <p className="mt-4 text-ash">Serviços em breve.</p>
              )}
            </Reveal>

            <Reveal className="mt-14">
              <h2 className="font-display text-2xl">Dias e horários de atendimento</h2>
              <ul className="mt-5 grid gap-2 sm:grid-cols-2">
                {schedule.map((d, i) => {
                  const w = [1, 2, 3, 4, 5, 6, 0][i];
                  return (
                    <li key={w} className="flex justify-between rounded-xl border border-white/[0.06] px-4 py-3 text-sm">
                      <span className="text-bone/80">{WEEKDAYS[w]}</span>
                      {d?.is_working ? (
                        <span>
                          {t(d.start_time)} – {t(d.end_time)}
                          {d.break_start && <span className="block text-right text-[11px] text-ash">intervalo {t(d.break_start)}–{t(d.break_end)}</span>}
                        </span>
                      ) : (
                        <span className="text-ash">Folga</span>
                      )}
                    </li>
                  );
                })}
              </ul>
            </Reveal>
          </div>
        </div>
      </div>
    </section>
  );
}
