"use client";
import Link from "next/link";
import { AnimatePresence, motion } from "framer-motion";
import { useMemo, useState } from "react";
import { ArrowLeft, ArrowRight, CalendarPlus, Check, Clock, Loader2, Scissors, User } from "lucide-react";
import type { Professional, PublicAppointment, Service, Slot } from "@/lib/types";
import { formatDateTime, formatDuration, formatPrice } from "@/lib/format";
import { Button } from "@/components/ui/Button";
import { Avatar } from "@/components/site/ProfessionalCard";
import { DateTimePicker } from "./DateTimePicker";
import { maskPhone } from "./phone";

const STEPS = ["Serviço", "Profissional", "Data e horário", "Seus dados", "Confirmação"];

type Props = {
  services: Service[];
  professionals: Professional[];
  timezone: string;
  windowDays: number;
  initialService?: string;
  initialProfessional?: string;
};

function priceFor(p: Professional | undefined, s: Service | undefined) {
  const ps = p?.professional_services?.find((x) => x.service_id === s?.id);
  return {
    price: ps?.price ?? s?.price ?? null,
    duration: ps?.duration_minutes ?? s?.duration_minutes ?? 0,
  };
}

function googleCalendarUrl(a: PublicAppointment) {
  const f = (iso: string) => iso.replace(/[-:]/g, "").replace(/\.\d+/, "").replace(/\+00:?00$/, "Z");
  const toUtc = (iso: string) => f(new Date(iso).toISOString());
  const q = new URLSearchParams({
    action: "TEMPLATE",
    text: `${a.service.name} — Barbearia Barba Negra`,
    dates: `${toUtc(a.starts_at)}/${toUtc(a.ends_at)}`,
    details: `Profissional: ${a.professional.name}`,
  });
  return `https://calendar.google.com/calendar/render?${q}`;
}

export function BookingWizard({ services, professionals, timezone, windowDays, initialService, initialProfessional }: Props) {
  const startStep = initialService && initialProfessional ? 2 : initialService ? 1 : 0;
  const [step, setStep] = useState(startStep);
  const [dir, setDir] = useState(1);
  const [serviceId, setServiceId] = useState<string | undefined>(
    services.some((s) => s.id === initialService) ? initialService : undefined,
  );
  const [professionalId, setProfessionalId] = useState<string | undefined>(initialProfessional);
  const [date, setDate] = useState<string | null>(null);
  const [slot, setSlot] = useState<Slot | null>(null);
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [notes, setNotes] = useState("");
  const [website, setWebsite] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState<PublicAppointment | null>(null);

  const service = services.find((s) => s.id === serviceId);
  const professional = professionals.find((p) => p.id === professionalId);

  // Serviços oferecidos pelo profissional pré-selecionado (vindo do perfil)
  const visibleServices = useMemo(() => {
    const p = professionals.find((x) => x.id === initialProfessional);
    if (!p) return services;
    const ids = new Set(p.professional_services?.map((s) => s.service_id));
    const list = services.filter((s) => ids.has(s.id));
    return list.length ? list : services;
  }, [services, professionals, initialProfessional]);

  const eligible = useMemo(
    () => professionals.filter((p) => p.is_available && p.professional_services?.some((s) => s.service_id === serviceId)),
    [professionals, serviceId],
  );
  const { price, duration } = priceFor(professional, service);
  const digits = phone.replace(/\D/g, "");
  const validData = name.trim().length >= 2 && (digits.length === 10 || digits.length === 11);

  const go = (n: number) => {
    setDir(n > step ? 1 : -1);
    setError(null);
    setStep(n);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const chooseService = (id: string) => {
    setServiceId(id);
    setSlot(null);
    setDate(null);
    const stillOk = professionals.find((p) => p.id === professionalId && p.is_available && p.professional_services?.some((s) => s.service_id === id));
    if (stillOk) go(2);
    else {
      setProfessionalId(undefined);
      go(1);
    }
  };

  async function submit() {
    if (!service || !professional || !slot) return;
    setSubmitting(true);
    setError(null);
    try {
      const res = await fetch("/api/appointments", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          service_id: service.id,
          professional_id: professional.id,
          starts_at: slot.slot_start,
          name: name.trim(),
          whatsapp: digits,
          notes: notes.trim() || null,
          website,
        }),
      });
      const j = await res.json();
      if (!res.ok) {
        setError(j.error?.message ?? "Não foi possível concluir o agendamento.");
        if (j.error?.code === "SLOT_UNAVAILABLE") {
          setSlot(null);
          setTimeout(() => go(2), 1800);
        }
        return;
      }
      setDone(j.data);
      window.scrollTo({ top: 0, behavior: "smooth" });
    } catch {
      setError("Falha de conexão. Verifique sua internet e tente novamente.");
    } finally {
      setSubmitting(false);
    }
  }

  if (done) return <Success a={done} />;

  if (!services.length || !professionals.some((p) => p.is_available))
    return (
      <div className="card p-10 text-center">
        <p className="font-display text-2xl">Agendamento online em breve</p>
        <p className="mt-3 text-ash">Os serviços e a agenda dos profissionais ainda estão sendo configurados.</p>
      </div>
    );

  return (
    <div className="grid gap-8 lg:grid-cols-[1fr_340px]">
      <div className="min-w-0">
        {/* Progresso */}
        <ol className="mb-8 flex items-center gap-2" aria-label="Etapas do agendamento">
          {STEPS.map((label, i) => (
            <li key={label} className="flex flex-1 flex-col gap-2">
              <div className="relative h-1 overflow-hidden rounded-full bg-white/[0.07]">
                <motion.div
                  className="absolute inset-y-0 left-0 bg-gradient-to-r from-gold-deep to-gold-light"
                  initial={false}
                  animate={{ width: i <= step ? "100%" : "0%" }}
                  transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
                />
              </div>
              <span className={`hidden text-[11px] font-semibold uppercase tracking-wider sm:block ${i === step ? "text-gold" : i < step ? "text-bone/70" : "text-ash/50"}`} aria-current={i === step ? "step" : undefined}>
                {label}
              </span>
            </li>
          ))}
        </ol>
        <p className="mb-6 text-xs font-semibold uppercase tracking-wider text-gold sm:hidden">
          Etapa {step + 1} de {STEPS.length} · {STEPS[step]}
        </p>

        <AnimatePresence mode="wait" custom={dir}>
          <motion.div
            key={step}
            custom={dir}
            initial={{ opacity: 0, x: dir * 40 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: dir * -40 }}
            transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
          >
            {step === 0 && (
              <section aria-labelledby="h-servico">
                <h2 id="h-servico" className="font-display text-3xl">Escolha o serviço</h2>
                <div className="mt-6 grid gap-3 sm:grid-cols-2">
                  {visibleServices.map((s) => (
                    <motion.button
                      key={s.id}
                      type="button"
                      whileHover={{ y: -3 }}
                      whileTap={{ scale: 0.98 }}
                      onClick={() => chooseService(s.id)}
                      className={`card flex flex-col p-5 text-left transition-colors ${serviceId === s.id ? "!border-gold" : "hover:border-gold/40"}`}
                    >
                      <span className="flex items-start justify-between gap-3">
                        <span className="font-semibold">{s.name}</span>
                        <span className="shrink-0 text-sm text-gold-light">{s.price === null ? "A confirmar" : `a partir de ${formatPrice(s.price)}`}</span>
                      </span>
                      {s.description && <span className="mt-2 line-clamp-2 text-sm text-ash">{s.description}</span>}
                      <span className="mt-3 inline-flex items-center gap-1.5 text-xs text-ash">
                        <Clock className="h-3.5 w-3.5" /> {formatDuration(s.duration_minutes)}
                      </span>
                    </motion.button>
                  ))}
                </div>
              </section>
            )}

            {step === 1 && (
              <section aria-labelledby="h-prof">
                <h2 id="h-prof" className="font-display text-3xl">Escolha o profissional</h2>
                {eligible.length === 0 ? (
                  <p className="mt-6 rounded-xl border border-white/10 p-5 text-ash">Nenhum profissional disponível para este serviço no momento.</p>
                ) : (
                  <div className="mt-6 grid gap-3 sm:grid-cols-2">
                    {eligible.map((p) => {
                      const pp = priceFor(p, service);
                      return (
                        <motion.button
                          key={p.id}
                          type="button"
                          whileHover={{ y: -3 }}
                          whileTap={{ scale: 0.98 }}
                          onClick={() => {
                            setProfessionalId(p.id);
                            setSlot(null);
                            setDate(null);
                            go(2);
                          }}
                          className={`card flex items-center gap-4 p-4 text-left transition-colors ${professionalId === p.id ? "!border-gold" : "hover:border-gold/40"}`}
                        >
                          <span className="relative h-16 w-16 shrink-0 overflow-hidden rounded-full border border-white/10">
                            <Avatar p={p} />
                          </span>
                          <span className="min-w-0">
                            <span className="block font-semibold">{p.name}</span>
                            {p.specialties.length > 0 && <span className="block truncate text-xs text-ash">{p.specialties.join(" · ")}</span>}
                            <span className="mt-1 block text-sm text-gold-light">
                              {formatPrice(pp.price)} · {formatDuration(pp.duration)}
                            </span>
                          </span>
                        </motion.button>
                      );
                    })}
                  </div>
                )}
              </section>
            )}

            {step === 2 && service && professional && (
              <section aria-labelledby="h-data">
                <h2 id="h-data" className="mb-6 font-display text-3xl">Quando fica melhor?</h2>
                <DateTimePicker
                  professionalId={professional.id}
                  serviceId={service.id}
                  timezone={timezone}
                  windowDays={windowDays}
                  date={date}
                  slot={slot}
                  onDate={(d) => {
                    setDate(d);
                    setSlot(null);
                  }}
                  onSlot={(s) => {
                    setSlot(s);
                    go(3);
                  }}
                />
              </section>
            )}

            {step === 3 && (
              <section aria-labelledby="h-dados">
                <h2 id="h-dados" className="font-display text-3xl">Seus dados</h2>
                <p className="mt-2 text-sm text-ash">Usaremos seu WhatsApp apenas para falar sobre este agendamento.</p>
                <form
                  className="mt-6 space-y-5"
                  onSubmit={(e) => {
                    e.preventDefault();
                    if (validData) go(4);
                  }}
                >
                  <div>
                    <label htmlFor="nome" className="label">Nome completo</label>
                    <input id="nome" className="field" value={name} onChange={(e) => setName(e.target.value)} autoComplete="name" required minLength={2} maxLength={80} placeholder="Como devemos chamar você?" />
                  </div>
                  <div>
                    <label htmlFor="whats" className="label">WhatsApp</label>
                    <input id="whats" className="field" value={phone} onChange={(e) => setPhone(maskPhone(e.target.value))} inputMode="tel" autoComplete="tel-national" required placeholder="(00) 00000-0000" />
                    {phone && !(digits.length === 10 || digits.length === 11) && <p className="mt-1.5 text-xs text-danger">Informe DDD + número.</p>}
                  </div>
                  <div>
                    <label htmlFor="obs" className="label">Observações (opcional)</label>
                    <textarea id="obs" className="field min-h-24 resize-y" value={notes} onChange={(e) => setNotes(e.target.value)} maxLength={500} placeholder="Alguma preferência para o atendimento?" />
                  </div>
                  {/* armadilha anti-robô: humanos não veem este campo */}
                  <div aria-hidden className="absolute -left-[9999px] h-0 overflow-hidden">
                    <label htmlFor="website">Site</label>
                    <input id="website" tabIndex={-1} autoComplete="off" value={website} onChange={(e) => setWebsite(e.target.value)} />
                  </div>
                  <Button type="submit" size="lg" disabled={!validData} className="w-full sm:w-auto">
                    Revisar agendamento <ArrowRight className="h-4 w-4" />
                  </Button>
                </form>
              </section>
            )}

            {step === 4 && service && professional && slot && (
              <section aria-labelledby="h-conf">
                <h2 id="h-conf" className="font-display text-3xl">Confirme seu agendamento</h2>
                <dl className="mt-6 divide-y divide-white/[0.06] rounded-2xl border border-white/[0.08]">
                  {[
                    ["Serviço", service.name],
                    ["Profissional", professional.name],
                    ["Data e horário", formatDateTime(slot.slot_start, timezone)],
                    ["Duração", formatDuration(duration)],
                    ["Valor", formatPrice(price)],
                    ["Nome", name],
                    ["WhatsApp", phone],
                  ].map(([k, v]) => (
                    <div key={k} className="flex justify-between gap-4 p-4 text-sm">
                      <dt className="text-ash">{k}</dt>
                      <dd className="text-right font-medium">{v}</dd>
                    </div>
                  ))}
                </dl>
                {error && (
                  <p role="alert" className="mt-5 rounded-xl border border-danger/30 bg-danger/10 p-4 text-sm text-danger">
                    {error}
                  </p>
                )}
                <Button onClick={submit} size="lg" disabled={submitting} className="mt-6 w-full sm:w-auto">
                  {submitting ? <Loader2 className="h-5 w-5 animate-spin" /> : <Check className="h-5 w-5" />}
                  {submitting ? "Confirmando…" : "Confirmar agendamento"}
                </Button>
              </section>
            )}
          </motion.div>
        </AnimatePresence>

        {step > 0 && (
          <button type="button" onClick={() => go(step - 1)} className="mt-8 inline-flex items-center gap-2 text-sm text-ash hover:text-gold">
            <ArrowLeft className="h-4 w-4" /> Voltar
          </button>
        )}
      </div>

      {/* Resumo */}
      <aside className="lg:sticky lg:top-28 lg:self-start">
        <div className="card p-6">
          <p className="text-xs font-bold uppercase tracking-[0.25em] text-gold">Resumo</p>
          <ul className="mt-5 space-y-4 text-sm">
            <li className="flex gap-3">
              <Scissors className="mt-0.5 h-4 w-4 shrink-0 text-gold" />
              <span className={service ? "" : "text-ash"}>{service?.name ?? "Serviço"}</span>
            </li>
            <li className="flex gap-3">
              <User className="mt-0.5 h-4 w-4 shrink-0 text-gold" />
              <span className={professional ? "" : "text-ash"}>{professional?.name ?? "Profissional"}</span>
            </li>
            <li className="flex gap-3">
              <CalendarPlus className="mt-0.5 h-4 w-4 shrink-0 text-gold" />
              <span className={slot ? "first-letter:uppercase" : "text-ash"}>{slot ? formatDateTime(slot.slot_start, timezone) : "Data e horário"}</span>
            </li>
          </ul>
          {service && professional && (
            <div className="mt-6 flex items-end justify-between border-t border-white/[0.07] pt-5">
              <span className="text-xs text-ash">{formatDuration(duration)}</span>
              <span className="font-display text-2xl text-gold-light">{formatPrice(price)}</span>
            </div>
          )}
        </div>
      </aside>
    </div>
  );
}

function Success({ a }: { a: PublicAppointment }) {
  const manage = `/agendamento/${a.token}`;
  return (
    <motion.div initial={{ opacity: 0, scale: 0.96 }} animate={{ opacity: 1, scale: 1 }} transition={{ duration: 0.6, ease: [0.22, 1, 0.36, 1] }} className="mx-auto max-w-xl text-center">
      <motion.div
        initial={{ scale: 0 }}
        animate={{ scale: 1 }}
        transition={{ type: "spring", stiffness: 200, damping: 14, delay: 0.15 }}
        className="mx-auto grid h-20 w-20 place-items-center rounded-full bg-gradient-to-br from-gold-light to-gold-deep text-ink shadow-[0_0_60px_-10px_rgba(201,164,92,.7)]"
      >
        <Check className="h-10 w-10" strokeWidth={3} />
      </motion.div>
      <h2 className="mt-8 font-display text-4xl">Agendamento confirmado!</h2>
      <p className="mt-3 text-ash">Tudo certo, {a.client.name.split(" ")[0]}. Te esperamos.</p>
      <dl className="mt-8 divide-y divide-white/[0.06] rounded-2xl border border-white/[0.08] text-left">
        {[
          ["Serviço", a.service.name],
          ["Profissional", a.professional.name],
          ["Quando", formatDateTime(a.starts_at, a.timezone)],
          ["Valor", formatPrice(a.price)],
        ].map(([k, v]) => (
          <div key={k} className="flex justify-between gap-4 p-4 text-sm">
            <dt className="text-ash">{k}</dt>
            <dd className="text-right font-medium first-letter:uppercase">{v}</dd>
          </div>
        ))}
      </dl>
      <p className="mt-6 rounded-xl border border-gold/20 bg-gold/[0.06] p-4 text-sm text-gold-light">
        Guarde o link abaixo: por ele você pode <strong>cancelar ou remarcar</strong> seu horário.
      </p>
      <div className="mt-6 flex flex-col gap-3 sm:flex-row sm:justify-center">
        <Button href={manage} variant="outline">Gerenciar agendamento</Button>
        <Button href={googleCalendarUrl(a)} external>
          <CalendarPlus className="h-4 w-4" /> Adicionar à agenda
        </Button>
      </div>
      <Link href="/" className="mt-8 inline-block text-sm text-ash hover:text-gold">Voltar ao início</Link>
    </motion.div>
  );
}
