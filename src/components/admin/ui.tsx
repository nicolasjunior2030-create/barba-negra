"use client";
import { AnimatePresence, motion } from "framer-motion";
import { createContext, useCallback, useContext, useEffect, useRef, useState } from "react";
import { AlertCircle, CheckCircle2, ImagePlus, Loader2, X } from "lucide-react";
import { uploadImage } from "./client";

// ------------------------------------------------------------------ Toasts
type Toast = { id: number; ok: boolean; text: string };
const ToastCtx = createContext<(ok: boolean, text: string) => void>(() => {});
export const useToast = () => useContext(ToastCtx);

export function ToastProvider({ children }: { children: React.ReactNode }) {
  const [list, setList] = useState<Toast[]>([]);
  const push = useCallback((ok: boolean, text: string) => {
    const id = Date.now() + Math.random();
    setList((l) => [...l, { id, ok, text }]);
    setTimeout(() => setList((l) => l.filter((t) => t.id !== id)), ok ? 3500 : 6000);
  }, []);
  return (
    <ToastCtx.Provider value={push}>
      {children}
      <div className="pointer-events-none fixed inset-x-0 bottom-20 z-[90] flex flex-col items-center gap-2 px-4 lg:bottom-6 lg:items-end lg:pr-6" aria-live="polite">
        <AnimatePresence>
          {list.map((t) => (
            <motion.div
              key={t.id}
              layout
              initial={{ opacity: 0, y: 20, scale: 0.95 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className={`pointer-events-auto flex max-w-md items-start gap-3 rounded-xl border px-4 py-3 text-sm shadow-2xl backdrop-blur-xl ${
                t.ok ? "border-success/30 bg-coal/95 text-bone" : "border-danger/40 bg-coal/95 text-bone"
              }`}
            >
              {t.ok ? <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-success" /> : <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-danger" />}
              {t.text}
            </motion.div>
          ))}
        </AnimatePresence>
      </div>
    </ToastCtx.Provider>
  );
}

// ------------------------------------------------------------------ Modal
export function Modal({ open, onClose, title, children, wide }: { open: boolean; onClose: () => void; title: string; children: React.ReactNode; wide?: boolean }) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    document.body.style.overflow = "hidden";
    setTimeout(() => ref.current?.querySelector<HTMLElement>("input,textarea,select")?.focus(), 50);
    return () => {
      window.removeEventListener("keydown", onKey);
      document.body.style.overflow = "";
    };
  }, [open, onClose]);
  return (
    <AnimatePresence>
      {open && (
        <motion.div className="fixed inset-0 z-[80] flex items-end justify-center bg-ink/70 backdrop-blur-sm sm:items-center sm:p-6" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onMouseDown={onClose}>
          <motion.div
            ref={ref}
            role="dialog"
            aria-modal="true"
            aria-label={title}
            onMouseDown={(e) => e.stopPropagation()}
            initial={{ y: 40, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            exit={{ y: 40, opacity: 0 }}
            transition={{ duration: 0.3, ease: [0.22, 1, 0.36, 1] }}
            className={`flex max-h-[92dvh] w-full flex-col rounded-t-3xl border border-white/10 bg-coal sm:rounded-3xl ${wide ? "sm:max-w-3xl" : "sm:max-w-lg"}`}
          >
            <div className="flex items-center justify-between border-b border-white/[0.07] px-6 py-4">
              <h2 className="font-display text-xl">{title}</h2>
              <button onClick={onClose} className="grid h-9 w-9 place-items-center rounded-full hover:bg-white/5" aria-label="Fechar">
                <X className="h-5 w-5" />
              </button>
            </div>
            <div className="overflow-y-auto px-6 py-5">{children}</div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

// ------------------------------------------------------------------ Campos
export function Field({ label, hint, children, className = "" }: { label: string; hint?: string; children: React.ReactNode; className?: string }) {
  return (
    <label className={`block ${className}`}>
      <span className="label">{label}</span>
      {children}
      {hint && <span className="mt-1 block text-xs text-ash">{hint}</span>}
    </label>
  );
}

export function Toggle({ checked, onChange, label }: { checked: boolean; onChange: (v: boolean) => void; label: string }) {
  return (
    <button type="button" role="switch" aria-checked={checked} onClick={() => onChange(!checked)} className="inline-flex items-center gap-3 text-sm">
      <span className={`relative h-6 w-11 rounded-full transition-colors ${checked ? "bg-gold" : "bg-white/10"}`}>
        <motion.span layout className="absolute top-1 h-4 w-4 rounded-full bg-white shadow" style={{ left: checked ? 24 : 4 }} transition={{ type: "spring", stiffness: 500, damping: 30 }} />
      </span>
      {label}
    </button>
  );
}

export function PageHeader({ title, text, action }: { title: string; text?: string; action?: React.ReactNode }) {
  return (
    <div className="mb-8 flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
      <div>
        <h1 className="font-display text-3xl sm:text-4xl">{title}</h1>
        {text && <p className="mt-1.5 text-sm text-ash">{text}</p>}
      </div>
      {action}
    </div>
  );
}

export function Empty({ children }: { children: React.ReactNode }) {
  return <div className="rounded-2xl border border-dashed border-white/10 p-10 text-center text-sm text-ash">{children}</div>;
}

export function Spinner() {
  return (
    <div className="flex items-center gap-2 py-10 text-sm text-ash">
      <Loader2 className="h-4 w-4 animate-spin" /> Carregando…
    </div>
  );
}

export function ImageInput({ value, onChange, folder, label = "Imagem", round }: { value: string | null; onChange: (url: string | null, path: string | null) => void; folder: "professionals" | "gallery" | "site"; label?: string; round?: boolean }) {
  const [busy, setBusy] = useState(false);
  const toast = useToast();
  return (
    <div>
      <span className="label">{label}</span>
      <div className="flex items-center gap-4">
        <div className={`relative grid h-24 w-24 shrink-0 place-items-center overflow-hidden border border-white/10 bg-white/[0.03] ${round ? "rounded-full" : "rounded-xl"}`}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          {value ? <img src={value} alt="" className="h-full w-full object-cover" /> : <ImagePlus className="h-6 w-6 text-ash" />}
          {busy && (
            <span className="absolute inset-0 grid place-items-center bg-ink/70">
              <Loader2 className="h-5 w-5 animate-spin text-gold" />
            </span>
          )}
        </div>
        <div className="flex flex-col gap-2">
          <label className="inline-flex h-9 cursor-pointer items-center rounded-full border border-white/15 px-4 text-xs font-semibold hover:border-gold/60">
            {value ? "Trocar imagem" : "Enviar imagem"}
            <input
              type="file"
              accept="image/jpeg,image/png,image/webp,image/avif"
              className="sr-only"
              onChange={async (e) => {
                const f = e.target.files?.[0];
                e.target.value = "";
                if (!f) return;
                setBusy(true);
                try {
                  const r = await uploadImage(f, folder);
                  onChange(r.url, r.path);
                } catch (err) {
                  toast(false, (err as Error).message);
                } finally {
                  setBusy(false);
                }
              }}
            />
          </label>
          {value && (
            <button type="button" className="text-left text-xs text-danger hover:underline" onClick={() => onChange(null, null)}>
              Remover
            </button>
          )}
          <span className="text-[11px] text-ash">JPG, PNG, WEBP · até 5 MB</span>
        </div>
      </div>
    </div>
  );
}

/** Confirmação simples antes de ações destrutivas. */
export function useConfirm() {
  return (msg: string) => window.confirm(msg);
}
