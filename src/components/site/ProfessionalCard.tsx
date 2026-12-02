"use client";
import Link from "next/link";
import { motion } from "framer-motion";
import { ArrowRight } from "lucide-react";
import type { Professional } from "@/lib/types";
import { Img } from "@/components/ui/Img";
import { LogoMark } from "./Logo";

export function Avatar({ p, className = "" }: { p: Pick<Professional, "name" | "photo_url">; className?: string }) {
  if (p.photo_url)
    return <Img src={p.photo_url} alt={`Foto de ${p.name}`} fill sizes="(max-width: 640px) 100vw, 400px" className={`object-cover ${className}`} />;
  const initials = p.name
    .split(" ")
    .map((s) => s[0])
    .slice(0, 2)
    .join("")
    .toUpperCase();
  return (
    <div className="absolute inset-0 grid place-items-center bg-[radial-gradient(circle_at_50%_30%,#2a2620,#0d0d0e)]">
      <LogoMark className="absolute h-2/3 w-2/3 opacity-[0.07]" />
      <span className="font-display text-6xl text-gold/80">{initials}</span>
    </div>
  );
}

export function ProfessionalCard({ p }: { p: Professional }) {
  return (
    <motion.article
      whileHover="hover"
      className="group relative overflow-hidden rounded-2xl border border-white/[0.07] bg-coal"
    >
      <div className="relative aspect-[4/5] overflow-hidden">
        <motion.div className="absolute inset-0" variants={{ hover: { scale: 1.06 } }} transition={{ duration: 0.9, ease: [0.22, 1, 0.36, 1] }}>
          <Avatar p={p} className="grayscale-[30%] transition duration-700 group-hover:grayscale-0" />
        </motion.div>
        <div className="absolute inset-0 bg-gradient-to-t from-ink via-ink/20 to-transparent" />
        <span
          className={`absolute left-4 top-4 inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-[11px] font-semibold backdrop-blur ${
            p.is_available ? "border-success/30 bg-success/10 text-success" : "border-white/10 bg-ink/60 text-ash"
          }`}
        >
          <span className={`h-1.5 w-1.5 rounded-full ${p.is_available ? "bg-success" : "bg-ash"}`} />
          {p.is_available ? "Disponível" : "Indisponível"}
        </span>
      </div>
      <div className="absolute inset-x-0 bottom-0 p-6">
        {p.role_title && <p className="text-[11px] font-bold uppercase tracking-[0.25em] text-gold">{p.role_title}</p>}
        <h3 className="mt-1 font-display text-3xl font-semibold">{p.name}</h3>
        {p.specialties.length > 0 && (
          <p className="mt-2 line-clamp-1 text-sm text-ash">{p.specialties.join(" · ")}</p>
        )}
        <div className="mt-5 flex gap-2">
          <Link
            href={`/profissionais/${p.slug}`}
            className="inline-flex h-10 items-center rounded-full border border-white/15 px-4 text-xs font-semibold transition hover:border-gold/60 hover:text-gold-light"
          >
            Ver perfil
          </Link>
          {p.is_available && (
            <Link
              href={`/agendar?profissional=${p.id}`}
              className="inline-flex h-10 items-center gap-1.5 rounded-full bg-gold px-4 text-xs font-bold text-ink transition hover:bg-gold-light"
            >
              Agendar <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          )}
        </div>
      </div>
    </motion.article>
  );
}
