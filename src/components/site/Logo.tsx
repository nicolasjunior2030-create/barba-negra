import Link from "next/link";
import { useId } from "react";

export function LogoMark({ className = "h-10 w-10" }: { className?: string }) {
  // id único por instância: um gradiente dentro de um bloco oculto não pode "apagar" os outros
  const gid = `bn-gold-${useId().replace(/:/g, "")}`;
  return (
    <svg viewBox="0 0 64 64" className={className} aria-hidden>
      <defs>
        <linearGradient id={gid} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#e6c987" />
          <stop offset=".5" stopColor="#c9a45c" />
          <stop offset="1" stopColor="#9a7a3a" />
        </linearGradient>
      </defs>
      <circle cx="32" cy="32" r="29" fill="none" stroke={`url(#${gid})`} strokeWidth="1.6" />
      <circle cx="32" cy="32" r="25" fill="none" stroke={`url(#${gid})`} strokeWidth=".6" strokeDasharray="1.5 2.5" />
      <path d="M19 27c3 13 8 20 13 20s10-7 13-20c-3 4-7 6-13 6s-10-2-13-6z" fill={`url(#${gid})`} />
      <path d="M24 22.5c2.5-1.6 5.2-2.4 8-2.4s5.5.8 8 2.4" fill="none" stroke={`url(#${gid})`} strokeWidth="2.2" strokeLinecap="round" />
    </svg>
  );
}

export function Logo({ name = "Barbearia Barba Negra", logoUrl }: { name?: string; logoUrl?: string | null }) {
  const [first, ...rest] = name.replace(/^Barbearia\s+/i, "").split(" ");
  return (
    <Link href="/" className="group flex items-center gap-3" aria-label={`${name} — início`}>
      {logoUrl ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={logoUrl} alt="" className="h-10 w-10 rounded-full object-cover" />
      ) : (
        <LogoMark className="h-10 w-10 transition-transform duration-700 group-hover:rotate-[20deg]" />
      )}
      <span className="flex flex-col leading-none">
        <span className="text-[9px] font-bold uppercase tracking-[0.42em] text-ash">Barbearia</span>
        <span className="font-display text-xl font-bold tracking-wide text-bone">
          {first} <span className="text-gold-gradient">{rest.join(" ")}</span>
        </span>
      </span>
    </Link>
  );
}
