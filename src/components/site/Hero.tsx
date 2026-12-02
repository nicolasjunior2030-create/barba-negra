"use client";
import { motion, useReducedMotion, useScroll, useTransform } from "framer-motion";
import { useRef } from "react";
import { CalendarClock, ChevronDown, Users } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { LogoMark } from "./Logo";
import { Img } from "@/components/ui/Img";

const ease = [0.22, 1, 0.36, 1] as const;

export function Hero({ tagline, heroImage }: { tagline: string; heroImage: string | null }) {
  const ref = useRef<HTMLElement>(null);
  const reduce = useReducedMotion();
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start start", "end start"] });
  const yArt = useTransform(scrollYProgress, [0, 1], [0, reduce ? 0 : 120]);
  const fade = useTransform(scrollYProgress, [0, 0.7], [1, 0]);

  // "Seu estilo começa aqui." → destaca a palavra "estilo"
  const words = tagline.split(" ");

  return (
    <section ref={ref} className="grain relative isolate flex min-h-[100svh] items-center overflow-hidden pt-28 pb-20">
      {/* Iluminação de estúdio */}
      <div aria-hidden className="absolute inset-0 -z-10">
        <div className="absolute left-1/2 top-[-20%] h-[70vh] w-[90vw] -translate-x-1/2 rounded-[50%] bg-[radial-gradient(closest-side,rgba(201,164,92,.20),transparent)]" />
        <div className="absolute bottom-0 left-0 h-64 w-full bg-gradient-to-t from-ink to-transparent" />
        <motion.div
          className="absolute -left-1/4 top-0 h-full w-1/3 rotate-12 bg-gradient-to-r from-transparent via-white/[0.035] to-transparent"
          animate={reduce ? undefined : { x: ["0%", "380%"] }}
          transition={{ duration: 9, repeat: Infinity, ease: "easeInOut", repeatDelay: 3 }}
        />
        <svg className="absolute inset-0 h-full w-full opacity-[0.07]" aria-hidden>
          <defs>
            <pattern id="grid" width="64" height="64" patternUnits="userSpaceOnUse">
              <path d="M64 0H0v64" fill="none" stroke="#c9a45c" strokeWidth=".5" />
            </pattern>
            <radialGradient id="fadeGrid">
              <stop offset="0" stopColor="#fff" />
              <stop offset="1" stopColor="#fff" stopOpacity="0" />
            </radialGradient>
            <mask id="m">
              <rect width="100%" height="100%" fill="url(#fadeGrid)" />
            </mask>
          </defs>
          <rect width="100%" height="100%" fill="url(#grid)" mask="url(#m)" />
        </svg>
      </div>

      <div className="mx-auto grid w-full max-w-7xl items-center gap-14 px-5 sm:px-8 lg:grid-cols-[1.15fr_.85fr]">
        <motion.div style={{ opacity: fade }}>
          <motion.span
            className="eyebrow"
            initial={{ opacity: 0, x: -20 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ duration: 0.8, delay: 0.2, ease }}
          >
            Barbearia Barba Negra
          </motion.span>
          <h1 className="mt-7 font-display text-[clamp(3rem,9vw,6.75rem)] font-semibold leading-[0.95] tracking-tight">
            {words.map((w, i) => {
              const highlight = /estilo/i.test(w);
              return (
                <span key={i} className="inline-block overflow-hidden pb-2 align-bottom">
                  <motion.span
                    className={`inline-block ${highlight ? "text-gold-gradient shine pr-2 italic" : ""}`}
                    initial={{ y: "110%" }}
                    animate={{ y: 0 }}
                    transition={{ duration: 1, delay: 0.35 + i * 0.09, ease }}
                  >
                    {w}&nbsp;
                  </motion.span>
                </span>
              );
            })}
          </h1>
          <motion.p
            className="mt-7 max-w-lg text-lg leading-relaxed text-bone/70"
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.9, delay: 0.9, ease }}
          >
            Corte, barba e cuidado com atenção a cada detalhe. Escolha o serviço, o profissional e o melhor horário — tudo
            online, em poucos toques.
          </motion.p>
          <motion.div
            className="mt-10 flex flex-col gap-3 sm:flex-row"
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.9, delay: 1.05, ease }}
          >
            <Button href="/agendar" size="lg">
              <CalendarClock className="h-5 w-5" /> Agendar horário
            </Button>
            <Button href="/profissionais" variant="outline" size="lg">
              <Users className="h-5 w-5" /> Conheça nossos profissionais
            </Button>
          </motion.div>
          <motion.ul
            className="mt-12 grid max-w-lg grid-cols-3 gap-4 border-t border-white/[0.08] pt-6 text-xs text-ash"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 1.3, duration: 1 }}
          >
            {[
              ["24h", "Agendamento online"],
              ["1 min", "Para reservar"],
              ["✓", "Confirmação imediata"],
            ].map(([a, b]) => (
              <li key={b}>
                <span className="block font-display text-2xl text-gold-light">{a}</span>
                {b}
              </li>
            ))}
          </motion.ul>
        </motion.div>

        {/* Arte: foto oficial (quando cadastrada) ou emblema */}
        <motion.div
          style={{ y: yArt }}
          initial={{ opacity: 0, scale: 0.92 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: 1.4, delay: 0.4, ease }}
          className="relative mx-auto hidden aspect-[4/5] w-full max-w-md lg:block"
        >
          <div className="absolute inset-0 rounded-t-[999px] border border-gold/25" />
          <div className="absolute inset-3 overflow-hidden rounded-t-[999px] border border-white/10 bg-gradient-to-b from-graphite to-coal">
            {heroImage ? (
              <Img src={heroImage} alt="Barbearia Barba Negra" fill priority sizes="28rem" className="object-cover" />
            ) : (
              <div className="relative grid h-full place-items-center">
                <div className="absolute inset-x-0 top-0 h-2/3 bg-[radial-gradient(closest-side,rgba(201,164,92,.25),transparent)]" />
                <motion.svg
                  viewBox="0 0 300 300"
                  className="absolute h-[85%] w-[85%]"
                  animate={reduce ? undefined : { rotate: 360 }}
                  transition={{ duration: 60, repeat: Infinity, ease: "linear" }}
                  aria-hidden
                >
                  <defs>
                    <path id="circ" d="M150,150 m-120,0 a120,120 0 1,1 240,0 a120,120 0 1,1 -240,0" />
                  </defs>
                  <text fill="#c9a45c" fontSize="13" fontWeight="600">
                    <textPath href="#circ" textLength="748" lengthAdjust="spacing">BARBEARIA • BARBA NEGRA • ESTILO • PRECISÃO • CUIDADO •</textPath>
                  </text>
                </motion.svg>
                <LogoMark className="relative h-40 w-40 drop-shadow-[0_0_40px_rgba(201,164,92,.35)]" />
              </div>
            )}
          </div>
          <div className="absolute -bottom-5 -left-6 rounded-2xl border border-white/10 bg-ink/80 px-5 py-4 backdrop-blur-xl">
            <p className="text-[10px] font-bold uppercase tracking-[0.3em] text-gold">Agenda aberta</p>
            <p className="mt-1 font-display text-lg">Reserve seu horário</p>
          </div>
        </motion.div>
      </div>

      <motion.a
        href="#sobre"
        aria-label="Rolar para a próxima seção"
        className="absolute bottom-6 left-1/2 hidden -translate-x-1/2 text-ash hover:text-gold sm:block"
        animate={reduce ? undefined : { y: [0, 8, 0] }}
        transition={{ duration: 2, repeat: Infinity }}
      >
        <ChevronDown className="h-6 w-6" />
      </motion.a>
    </section>
  );
}
