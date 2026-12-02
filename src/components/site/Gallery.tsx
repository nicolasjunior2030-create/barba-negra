"use client";
import { AnimatePresence, motion } from "framer-motion";
import { useCallback, useEffect, useMemo, useState } from "react";
import { ChevronLeft, ChevronRight, Expand, X } from "lucide-react";
import type { GalleryPhoto } from "@/lib/types";
import { Img } from "@/components/ui/Img";

function DemoBadge() {
  return (
    <span className="absolute right-3 top-3 z-10 rounded-full border border-gold/40 bg-ink/80 px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider text-gold backdrop-blur">
      Demonstração
    </span>
  );
}

/** Comparador "antes e depois" arrastável (mouse, toque e teclado). */
function BeforeAfter({ before, after, title }: { before: string; after: string; title: string }) {
  const [pos, setPos] = useState(50);
  return (
    <div className="relative h-full w-full select-none overflow-hidden">
      <Img src={after} alt={`${title} — depois`} fill sizes="90vw" className="object-contain" />
      <div className="absolute inset-0" style={{ clipPath: `inset(0 ${100 - pos}% 0 0)` }}>
        <Img src={before} alt={`${title} — antes`} fill sizes="90vw" className="object-contain" />
      </div>
      <div className="pointer-events-none absolute inset-y-0 w-px bg-gold" style={{ left: `${pos}%` }}>
        <span className="absolute top-1/2 -translate-x-1/2 -translate-y-1/2 rounded-full border border-gold bg-ink px-2 py-1 text-[10px] font-bold text-gold">
          ◀ ▶
        </span>
      </div>
      <span className="absolute bottom-3 left-3 rounded bg-ink/80 px-2 py-0.5 text-xs">Antes</span>
      <span className="absolute bottom-3 right-3 rounded bg-ink/80 px-2 py-0.5 text-xs">Depois</span>
      <input
        type="range"
        min={0}
        max={100}
        value={pos}
        onChange={(e) => setPos(Number(e.target.value))}
        aria-label="Comparar antes e depois"
        className="absolute inset-0 h-full w-full cursor-ew-resize opacity-0"
      />
    </div>
  );
}

export function Gallery({ photos, limit, showFilters = true }: { photos: GalleryPhoto[]; limit?: number; showFilters?: boolean }) {
  const categories = useMemo(() => ["Todos", ...Array.from(new Set(photos.map((p) => p.category)))], [photos]);
  const [cat, setCat] = useState("Todos");
  const [open, setOpen] = useState<number | null>(null);
  const list = useMemo(() => {
    const f = cat === "Todos" ? photos : photos.filter((p) => p.category === cat);
    return limit ? f.slice(0, limit) : f;
  }, [photos, cat, limit]);

  const close = useCallback(() => setOpen(null), []);
  const step = useCallback((d: number) => setOpen((i) => (i === null ? i : (i + d + list.length) % list.length)), [list.length]);

  useEffect(() => {
    if (open === null) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") close();
      if (e.key === "ArrowRight") step(1);
      if (e.key === "ArrowLeft") step(-1);
    };
    document.body.style.overflow = "hidden";
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = "";
      window.removeEventListener("keydown", onKey);
    };
  }, [open, close, step]);

  if (!photos.length)
    return <p className="rounded-2xl border border-dashed border-white/10 p-10 text-center text-ash">As fotos da barbearia serão publicadas em breve.</p>;

  const current = open !== null ? list[open] : null;

  return (
    <div>
      {showFilters && categories.length > 2 && (
        <div role="tablist" aria-label="Filtrar por categoria" className="scrollbar-none -mx-5 mb-8 flex gap-2 overflow-x-auto px-5 sm:mx-0 sm:flex-wrap sm:px-0">
          {categories.map((c) => (
            <button
              key={c}
              role="tab"
              aria-selected={cat === c}
              onClick={() => setCat(c)}
              className={`relative shrink-0 rounded-full px-5 py-2.5 text-sm font-medium transition-colors ${
                cat === c ? "text-ink" : "border border-white/10 text-bone/70 hover:text-bone"
              }`}
            >
              {cat === c && (
                <motion.span layoutId="gallery-pill" className="absolute inset-0 rounded-full bg-gold" transition={{ type: "spring", stiffness: 400, damping: 32 }} />
              )}
              <span className="relative">{c}</span>
            </button>
          ))}
        </div>
      )}

      <motion.ul layout className="grid grid-cols-2 gap-3 sm:gap-4 md:grid-cols-3">
        <AnimatePresence mode="popLayout">
          {list.map((p, i) => (
            <motion.li
              layout
              key={p.id}
              initial={{ opacity: 0, scale: 0.94 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.94 }}
              transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
              className={i % 5 === 0 ? "md:row-span-2" : ""}
            >
              <button
                onClick={() => setOpen(i)}
                className="group relative block h-full min-h-48 w-full overflow-hidden rounded-xl border border-white/[0.06] bg-coal sm:min-h-64"
                aria-label={`Ampliar: ${p.title ?? p.category}`}
              >
                {p.is_demo && <DemoBadge />}
                <Img
                  src={p.image_url}
                  alt={p.title ?? `Foto — ${p.category}`}
                  fill
                  sizes="(max-width: 768px) 50vw, 33vw"
                  className="object-cover transition duration-700 ease-[var(--ease-premium)] group-hover:scale-105"
                />
                <span className="absolute inset-0 flex items-end bg-gradient-to-t from-ink/90 via-transparent to-transparent p-4 opacity-100 transition-opacity duration-500 sm:opacity-0 sm:group-hover:opacity-100">
                  <span className="flex w-full items-center justify-between text-left">
                    <span>
                      <span className="block text-[10px] font-bold uppercase tracking-wider text-gold">{p.category}</span>
                      {p.title && <span className="mt-0.5 block text-sm">{p.title}</span>}
                    </span>
                    <Expand className="h-4 w-4 text-gold" />
                  </span>
                </span>
                {p.before_image_url && (
                  <span className="absolute left-3 top-3 rounded-full bg-gold px-2 py-0.5 text-[10px] font-bold text-ink">Antes/Depois</span>
                )}
              </button>
            </motion.li>
          ))}
        </AnimatePresence>
      </motion.ul>

      <AnimatePresence>
        {current && (
          <motion.div
            role="dialog"
            aria-modal="true"
            aria-label={current.title ?? "Foto ampliada"}
            className="fixed inset-0 z-[70] flex flex-col bg-ink/95 backdrop-blur-xl"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={close}
          >
            <div className="flex items-center justify-between p-4 sm:p-6" onClick={(e) => e.stopPropagation()}>
              <div>
                <p className="text-[11px] font-bold uppercase tracking-wider text-gold">{current.category}</p>
                <p className="font-display text-lg">{current.title}</p>
                {current.is_demo && <p className="text-xs text-ash">Imagem provisória de demonstração</p>}
              </div>
              <button onClick={close} className="grid h-11 w-11 place-items-center rounded-full border border-white/15 hover:border-gold" aria-label="Fechar">
                <X className="h-5 w-5" />
              </button>
            </div>
            <div className="relative flex-1" onClick={(e) => e.stopPropagation()}>
              <motion.div
                key={current.id}
                className="absolute inset-4 sm:inset-x-20"
                initial={{ opacity: 0, scale: 0.96 }}
                animate={{ opacity: 1, scale: 1 }}
                transition={{ duration: 0.4 }}
                drag="x"
                dragConstraints={{ left: 0, right: 0 }}
                dragElastic={0.3}
                onDragEnd={(_, info) => {
                  if (current.before_image_url) return;
                  if (info.offset.x < -80) step(1);
                  if (info.offset.x > 80) step(-1);
                }}
              >
                {current.before_image_url ? (
                  <BeforeAfter before={current.before_image_url} after={current.image_url} title={current.title ?? ""} />
                ) : (
                  <Img src={current.image_url} alt={current.title ?? current.category} fill sizes="100vw" className="object-contain" />
                )}
              </motion.div>
              {list.length > 1 && (
                <>
                  <button onClick={() => step(-1)} aria-label="Anterior" className="absolute left-2 top-1/2 grid h-11 w-11 -translate-y-1/2 place-items-center rounded-full border border-white/15 bg-ink/70 hover:border-gold sm:left-6">
                    <ChevronLeft className="h-5 w-5" />
                  </button>
                  <button onClick={() => step(1)} aria-label="Próxima" className="absolute right-2 top-1/2 grid h-11 w-11 -translate-y-1/2 place-items-center rounded-full border border-white/15 bg-ink/70 hover:border-gold sm:right-6">
                    <ChevronRight className="h-5 w-5" />
                  </button>
                </>
              )}
            </div>
            <p className="p-4 text-center text-xs text-ash">
              {open! + 1} / {list.length}
            </p>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
