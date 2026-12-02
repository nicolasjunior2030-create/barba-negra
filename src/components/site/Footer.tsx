import Link from "next/link";
import { Mail, MapPin, Phone } from "lucide-react";
import { InstagramIcon as Instagram } from "@/components/ui/InstagramIcon";
import { LogoMark } from "./Logo";
import { WhatsAppIcon } from "./WhatsAppButton";
import type { BusinessHour, Settings } from "@/lib/types";
import { WEEKDAYS, formatWhatsapp, fullAddress, whatsappLink } from "@/lib/format";
import { groupHours } from "./hours";

export function Footer({ settings, hours }: { settings: Settings; hours: BusinessHour[] }) {
  const addr = fullAddress(settings);
  const wa = whatsappLink(settings.whatsapp, settings.whatsapp_message);
  const grouped = groupHours(hours);
  return (
    <footer className="relative overflow-hidden border-t border-white/[0.06] bg-coal">
      <div aria-hidden className="pointer-events-none absolute -bottom-40 left-1/2 h-80 w-[60rem] -translate-x-1/2 rounded-full bg-gold/[0.06] blur-3xl" />
      <div className="relative mx-auto grid max-w-7xl gap-12 px-5 py-16 sm:px-8 md:grid-cols-2 lg:grid-cols-4">
        <div className="lg:col-span-1">
          <div className="flex items-center gap-3">
            <LogoMark className="h-12 w-12" />
            <div>
              <p className="text-[9px] font-bold uppercase tracking-[0.42em] text-ash">Barbearia</p>
              <p className="font-display text-2xl font-bold">
                Barba <span className="text-gold-gradient">Negra</span>
              </p>
            </div>
          </div>
          <p className="mt-5 max-w-xs text-sm leading-relaxed text-ash">{settings.tagline}</p>
        </div>

        <div>
          <h3 className="text-xs font-bold uppercase tracking-[0.25em] text-gold">Navegação</h3>
          <ul className="mt-5 space-y-3 text-sm text-bone/80">
            {[
              ["/agendar", "Agendar horário"],
              ["/profissionais", "Profissionais"],
              ["/galeria", "Galeria de cortes"],
              ["/#servicos", "Serviços"],
              ["/#contato", "Contato"],
            ].map(([h, l]) => (
              <li key={h}>
                <Link href={h} className="transition-colors hover:text-gold-light">
                  {l}
                </Link>
              </li>
            ))}
          </ul>
        </div>

        <div>
          <h3 className="text-xs font-bold uppercase tracking-[0.25em] text-gold">Contato</h3>
          <ul className="mt-5 space-y-3 text-sm text-bone/80">
            <li className="flex gap-3">
              <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-gold" />
              <span>{addr ?? <span className="text-ash">Endereço em breve</span>}</span>
            </li>
            {wa && (
              <li>
                <a href={wa} target="_blank" rel="noopener noreferrer" className="flex gap-3 hover:text-gold-light">
                  <WhatsAppIcon className="h-4 w-4 shrink-0 text-gold" /> {formatWhatsapp(settings.whatsapp)}
                </a>
              </li>
            )}
            {settings.phone && (
              <li>
                <a href={`tel:+${settings.phone.length <= 11 ? "55" + settings.phone : settings.phone}`} className="flex gap-3 hover:text-gold-light">
                  <Phone className="h-4 w-4 shrink-0 text-gold" /> {formatWhatsapp(settings.phone)}
                </a>
              </li>
            )}
            {settings.email && (
              <li>
                <a href={`mailto:${settings.email}`} className="flex gap-3 hover:text-gold-light">
                  <Mail className="h-4 w-4 shrink-0 text-gold" /> {settings.email}
                </a>
              </li>
            )}
            {settings.instagram && (
              <li>
                <a href={`https://instagram.com/${settings.instagram}`} target="_blank" rel="noopener noreferrer" className="flex gap-3 hover:text-gold-light">
                  <Instagram className="h-4 w-4 shrink-0 text-gold" /> @{settings.instagram}
                </a>
              </li>
            )}
          </ul>
        </div>

        <div>
          <h3 className="text-xs font-bold uppercase tracking-[0.25em] text-gold">Horários</h3>
          {grouped.length ? (
            <ul className="mt-5 space-y-2 text-sm">
              {grouped.map((g) => (
                <li key={g.label} className="flex justify-between gap-4 border-b border-white/[0.05] pb-2">
                  <span className="text-bone/80">{g.label}</span>
                  <span className={g.closed ? "text-ash" : "text-bone"}>{g.value}</span>
                </li>
              ))}
            </ul>
          ) : (
            <p className="mt-5 text-sm text-ash">Horários em breve.</p>
          )}
        </div>
      </div>
      <div className="relative border-t border-white/[0.06]">
        <div className="mx-auto flex max-w-7xl flex-col items-center justify-between gap-3 px-5 py-6 text-xs text-ash sm:flex-row sm:px-8">
          <p>© {new Date().getFullYear()} {settings.business_name}. Todos os direitos reservados.</p>
          <Link href="/admin" className="transition-colors hover:text-gold">
            Área administrativa
          </Link>
        </div>
      </div>
    </footer>
  );
}

export { WEEKDAYS };
