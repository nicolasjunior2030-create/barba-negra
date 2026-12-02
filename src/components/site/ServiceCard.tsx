"use client";
import Link from "next/link";
import { motion } from "framer-motion";
import { ArrowUpRight, Clock } from "lucide-react";
import type { Service } from "@/lib/types";
import { formatDuration, formatPrice } from "@/lib/format";

export function ServiceCard({ service, index }: { service: Service; index: number }) {
  return (
    <motion.div whileHover={{ y: -6 }} transition={{ type: "spring", stiffness: 300, damping: 22 }} className="h-full">
      <Link
        href={`/agendar?servico=${service.id}`}
        className="card group flex h-full flex-col overflow-hidden p-7 transition-colors duration-500 hover:border-gold/30"
      >
        <span aria-hidden className="pointer-events-none absolute -right-16 -top-16 h-40 w-40 rounded-full bg-gold/0 blur-2xl transition-all duration-700 group-hover:bg-gold/15" />
        <div className="flex items-start justify-between">
          <span className="font-display text-sm italic text-gold/70">{String(index + 1).padStart(2, "0")}</span>
          <ArrowUpRight className="h-5 w-5 text-ash transition-all duration-500 group-hover:-translate-y-0.5 group-hover:translate-x-0.5 group-hover:text-gold" />
        </div>
        <h3 className="mt-8 font-display text-2xl font-semibold text-bone">{service.name}</h3>
        {service.description && <p className="mt-3 line-clamp-3 text-sm leading-relaxed text-ash">{service.description}</p>}
        <div className="mt-auto flex items-end justify-between pt-8">
          <span className="inline-flex items-center gap-1.5 text-xs text-ash">
            <Clock className="h-3.5 w-3.5" /> {formatDuration(service.duration_minutes)}
          </span>
          <span className={`font-display text-xl ${service.price === null ? "text-sm text-ash" : "text-gold-light"}`}>
            {service.price === null ? "Preço a confirmar" : `${formatPrice(service.price)}`}
          </span>
        </div>
      </Link>
    </motion.div>
  );
}
