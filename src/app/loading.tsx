import { LogoMark } from "@/components/site/Logo";

/** Carregamento elegante entre páginas. */
export default function Loading() {
  return (
    <div className="fixed inset-0 z-[80] grid place-items-center bg-ink" role="status" aria-label="Carregando">
      <div className="relative grid place-items-center">
        <span className="absolute h-24 w-24 animate-spin rounded-full border border-transparent border-t-gold [animation-duration:1.2s]" />
        <span className="absolute h-24 w-24 rounded-full border border-white/5" />
        <LogoMark className="h-12 w-12 animate-pulse" />
      </div>
    </div>
  );
}
