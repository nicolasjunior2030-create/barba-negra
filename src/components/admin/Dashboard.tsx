"use client";
import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { motion } from "framer-motion";
import { AlertTriangle, ArrowRight, CalendarCheck, CircleDollarSign, Receipt, TrendingUp, UserPlus, XCircle } from "lucide-react";
import { api } from "./client";
import { PageHeader, Spinner } from "./ui";
import type { Appointment } from "@/lib/types";
import { STATUS_LABEL, addDaysISO, formatPrice, formatTime, localDateISO } from "@/lib/format";

type Stats = {
  totals: { appointments: number; confirmed: number; completed: number; cancelled: number; no_show: number; revenue: number; expected: number; avg_ticket: number; new_clients: number };
  by_professional: { id: string; name: string; appointments: number; completed: number; revenue: number }[];
  by_service: { id: string; name: string; appointments: number; revenue: number }[];
  by_day: { date: string; appointments: number; revenue: number }[];
};

const RANGES = [
  { d: 7, l: "7 dias" },
  { d: 30, l: "30 dias" },
  { d: 90, l: "90 dias" },
];

export function Dashboard({ pending, timezone }: { pending: { label: string; href: string }[]; timezone: string }) {
  const [days, setDays] = useState(30);
  const [stats, setStats] = useState<Stats | null>(null);
  const [today, setToday] = useState<Appointment[] | null>(null);
  const [err, setErr] = useState<string | null>(null);
  const todayISO = useMemo(() => localDateISO(new Date(), timezone), [timezone]);

  useEffect(() => {
    setStats(null);
    api<Stats>(`/api/stats?from=${addDaysISO(todayISO, -(days - 1))}&to=${todayISO}`).then(setStats).catch((e) => setErr(e.message));
  }, [days, todayISO]);

  useEffect(() => {
    const start = new Date(`${todayISO}T00:00:00`);
    // janela ampla e filtragem local pelo fuso da barbearia
    const from = new Date(start.getTime() - 36e5 * 14).toISOString();
    const to = new Date(start.getTime() + 36e5 * 38).toISOString();
    api<Appointment[]>(`/api/appointments?from=${from}&to=${to}&status=confirmed,completed`)
      .then((l) => setToday(l.filter((a) => localDateISO(new Date(a.starts_at), timezone) === todayISO)))
      .catch((e) => setErr(e.message));
  }, [todayISO, timezone]);

  const t = stats?.totals;
  const kpis = t
    ? [
        { icon: CircleDollarSign, label: "Faturamento registrado", value: formatPrice(t.revenue), note: "Atendimentos realizados" },
        { icon: CalendarCheck, label: "Atendimentos realizados", value: String(t.completed), note: `${t.appointments} agendamentos no período` },
        { icon: Receipt, label: "Ticket médio", value: formatPrice(t.avg_ticket), note: "Por atendimento realizado" },
        { icon: TrendingUp, label: "Previsto (confirmados)", value: formatPrice(t.expected), note: `${t.confirmed} confirmados` },
        { icon: XCircle, label: "Cancelamentos e faltas", value: String(t.cancelled + t.no_show), note: `${t.no_show} faltas` },
        { icon: UserPlus, label: "Novos clientes", value: String(t.new_clients), note: "Cadastrados no período" },
      ]
    : [];

  return (
    <>
      <PageHeader
        title="Visão geral"
        text="Agenda do dia, estatísticas e faturamento registrado."
        action={
          <div role="tablist" className="flex gap-1 rounded-full border border-white/10 p-1">
            {RANGES.map((r) => (
              <button key={r.d} role="tab" aria-selected={days === r.d} onClick={() => setDays(r.d)} className={`rounded-full px-4 py-1.5 text-xs font-semibold transition ${days === r.d ? "bg-gold text-ink" : "text-ash hover:text-bone"}`}>
                {r.l}
              </button>
            ))}
          </div>
        }
      />

      {pending.length > 0 && (
        <section className="mb-8 rounded-2xl border border-gold/25 bg-gold/[0.05] p-5">
          <p className="flex items-center gap-2 text-sm font-semibold text-gold-light">
            <AlertTriangle className="h-4 w-4" /> Informações a confirmar antes de publicar
          </p>
          <ul className="mt-3 grid gap-2 sm:grid-cols-2">
            {pending.map((p) => (
              <li key={p.label}>
                <Link href={p.href} className="flex items-center justify-between rounded-lg bg-ink/40 px-3 py-2 text-sm hover:text-gold-light">
                  {p.label} <ArrowRight className="h-3.5 w-3.5" />
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}

      {err && <p className="mb-6 rounded-xl border border-danger/30 bg-danger/10 p-4 text-sm text-danger">{err}</p>}

      {!stats ? (
        <Spinner />
      ) : (
        <>
          <div className="grid grid-cols-2 gap-3 lg:grid-cols-3">
            {kpis.map(({ icon: Icon, label, value, note }, i) => (
              <motion.div key={label} initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.05 }} className="card p-4 sm:p-5">
                <Icon className="h-4 w-4 text-gold" />
                <p className="mt-3 text-[11px] font-semibold uppercase tracking-wider text-ash">{label}</p>
                <p className="mt-1 font-display text-2xl sm:text-3xl">{value}</p>
                <p className="mt-1 text-[11px] text-ash">{note}</p>
              </motion.div>
            ))}
          </div>

          <RevenueChart data={stats.by_day} />

          <div className="mt-6 grid gap-6 lg:grid-cols-2">
            <RankTable title="Por profissional" rows={stats.by_professional.map((r) => ({ name: r.name, a: r.completed, b: r.revenue }))} colA="Realizados" />
            <RankTable title="Por serviço" rows={stats.by_service.map((r) => ({ name: r.name, a: r.appointments, b: r.revenue }))} colA="Agendados" />
          </div>
        </>
      )}

      <section className="card mt-6 p-5">
        <div className="flex items-center justify-between">
          <h2 className="font-display text-xl">Hoje</h2>
          <Link href="/admin/agendamentos" className="text-xs text-gold hover:text-gold-light">Ver agenda completa →</Link>
        </div>
        {!today ? (
          <Spinner />
        ) : today.length === 0 ? (
          <p className="mt-4 text-sm text-ash">Nenhum atendimento para hoje.</p>
        ) : (
          <ul className="mt-4 divide-y divide-white/[0.06]">
            {today.map((a) => (
              <li key={a.id} className="flex items-center gap-4 py-3 text-sm">
                <span className="w-14 font-display text-lg text-gold-light">{formatTime(a.starts_at, timezone)}</span>
                <span className="min-w-0 flex-1">
                  <span className="block truncate font-medium">{a.clients?.name}</span>
                  <span className="block truncate text-xs text-ash">{a.services?.name} · {a.professionals?.name}</span>
                </span>
                <span className="text-xs text-ash">{STATUS_LABEL[a.status]}</span>
              </li>
            ))}
          </ul>
        )}
      </section>
    </>
  );
}

/** Barras de faturamento diário — série única, dourado, tooltip por barra e tabela acessível. */
function RevenueChart({ data }: { data: Stats["by_day"] }) {
  const [hover, setHover] = useState<number | null>(null);
  const max = Math.max(...data.map((d) => Number(d.revenue)), 0);
  const total = data.reduce((s, d) => s + Number(d.revenue), 0);
  const fmtDay = (iso: string) => `${iso.slice(8, 10)}/${iso.slice(5, 7)}`;
  const ticks = max > 0 ? [max, max / 2, 0] : [0];
  return (
    <section className="card mt-6 p-5">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h2 className="font-display text-xl">Faturamento registrado por dia</h2>
        <p className="text-sm text-ash">Total: <span className="text-bone">{formatPrice(total)}</span></p>
      </div>
      {max === 0 ? (
        <p className="mt-6 text-sm text-ash">Ainda não há atendimentos marcados como realizados neste período. Marque-os em Agendamentos para registrar o faturamento.</p>
      ) : (
        <div className="mt-6 flex gap-3">
          <div className="flex h-48 flex-col justify-between text-right text-[10px] text-ash" aria-hidden>
            {ticks.map((t, i) => <span key={i}>{formatPrice(t).replace(",00", "")}</span>)}
          </div>
          <div className="relative flex-1">
            <div className="pointer-events-none absolute inset-0 flex flex-col justify-between" aria-hidden>
              {ticks.map((_, i) => <span key={i} className="h-px bg-white/[0.06]" />)}
            </div>
            <div className="relative flex h-48 items-end gap-[2px]" role="img" aria-label="Gráfico de barras do faturamento diário; veja a tabela abaixo">
              {data.map((d, i) => {
                const h = max ? (Number(d.revenue) / max) * 100 : 0;
                return (
                  <div key={d.date} className="relative flex h-full flex-1 items-end" onMouseEnter={() => setHover(i)} onMouseLeave={() => setHover(null)} onFocus={() => setHover(i)} onBlur={() => setHover(null)} tabIndex={0}>
                    <motion.div
                      className={`w-full rounded-t-[4px] ${hover === i ? "bg-gold-light" : "bg-gold"}`}
                      initial={{ height: 0 }}
                      animate={{ height: `${Math.max(h, Number(d.revenue) > 0 ? 2 : 0)}%` }}
                      transition={{ duration: 0.6, delay: i * 0.01, ease: [0.22, 1, 0.36, 1] }}
                    />
                    {hover === i && (
                      <div className="pointer-events-none absolute bottom-full left-1/2 z-10 mb-2 -translate-x-1/2 whitespace-nowrap rounded-lg border border-white/10 bg-ink px-3 py-2 text-xs shadow-xl">
                        <p className="text-ash">{fmtDay(d.date)}</p>
                        <p className="font-semibold">{formatPrice(Number(d.revenue))}</p>
                        <p className="text-ash">{d.appointments} atendimento(s)</p>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
            <div className="mt-2 flex justify-between text-[10px] text-ash" aria-hidden>
              <span>{fmtDay(data[0].date)}</span>
              <span>{fmtDay(data[data.length - 1].date)}</span>
            </div>
          </div>
        </div>
      )}
      <details className="mt-4 text-sm">
        <summary className="cursor-pointer text-xs text-ash hover:text-bone">Ver como tabela</summary>
        <table className="mt-3 w-full text-left text-xs">
          <thead className="text-ash"><tr><th className="py-1">Dia</th><th>Agendamentos</th><th className="text-right">Faturamento</th></tr></thead>
          <tbody>
            {data.filter((d) => d.appointments || Number(d.revenue)).map((d) => (
              <tr key={d.date} className="border-t border-white/[0.05]"><td className="py-1">{fmtDay(d.date)}</td><td>{d.appointments}</td><td className="text-right">{formatPrice(Number(d.revenue))}</td></tr>
            ))}
          </tbody>
        </table>
      </details>
    </section>
  );
}

function RankTable({ title, rows, colA }: { title: string; rows: { name: string; a: number; b: number }[]; colA: string }) {
  return (
    <section className="card p-5">
      <h2 className="font-display text-xl">{title}</h2>
      {rows.length === 0 ? (
        <p className="mt-4 text-sm text-ash">Sem dados no período.</p>
      ) : (
        <table className="mt-4 w-full text-sm">
          <thead className="text-left text-[11px] uppercase tracking-wider text-ash">
            <tr><th className="pb-2 font-semibold">Nome</th><th className="pb-2 text-right font-semibold">{colA}</th><th className="pb-2 text-right font-semibold">Faturado</th></tr>
          </thead>
          <tbody>
            {rows.map((r) => (
              <tr key={r.name} className="border-t border-white/[0.05]">
                <td className="py-2.5">{r.name}</td>
                <td className="py-2.5 text-right tabular-nums">{r.a}</td>
                <td className="py-2.5 text-right tabular-nums">{formatPrice(Number(r.b))}</td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </section>
  );
}
