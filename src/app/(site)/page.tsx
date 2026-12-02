import Link from "next/link";
import { ArrowRight, CalendarCheck, MapPin, Navigation, Quote, Scissors, Star, UserRound } from "lucide-react";
import { Hero } from "@/components/site/Hero";
import { SectionHeading } from "@/components/site/SectionHeading";
import { ServiceCard } from "@/components/site/ServiceCard";
import { ProfessionalCard } from "@/components/site/ProfessionalCard";
import { Gallery } from "@/components/site/Gallery";
import { WhatsAppIcon } from "@/components/site/WhatsAppButton";
import { groupHours } from "@/components/site/hours";
import { Reveal, Stagger, StaggerItem } from "@/components/ui/Reveal";
import { Button } from "@/components/ui/Button";
import { getBusinessHours, getGallery, getProfessionals, getReviews, getServices, getSettings } from "@/lib/data";
import { formatWhatsapp, fullAddress, whatsappLink } from "@/lib/format";

export default async function HomePage() {
  const [settings, services, professionals, photos, reviews, hours] = await Promise.all([
    getSettings(),
    getServices(),
    getProfessionals(),
    getGallery(),
    getReviews(),
    getBusinessHours(),
  ]);
  const featured = (services.some((s) => s.is_featured) ? services.filter((s) => s.is_featured) : services).slice(0, 6);
  const addr = fullAddress(settings);
  const wa = whatsappLink(settings.whatsapp, settings.whatsapp_message);
  const grouped = groupHours(hours);
  const mapsHref =
    settings.maps_url ?? (addr ? `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(addr)}` : null);

  return (
    <>
      <Hero tagline={settings.tagline} heroImage={settings.hero_image_url} />

      {/* Faixa de serviços */}
      {services.length > 0 && (
        <div className="relative overflow-hidden border-y border-white/[0.06] bg-coal py-5" aria-hidden>
          <div className="flex w-max animate-[marquee_40s_linear_infinite] gap-10 whitespace-nowrap">
            {[...services, ...services, ...services, ...services].map((s, i) => (
              <span key={i} className="flex items-center gap-10 font-display text-2xl italic text-bone/40">
                {s.name} <Scissors className="h-4 w-4 not-italic text-gold/60" />
              </span>
            ))}
          </div>
        </div>
      )}

      {/* Sobre */}
      <section id="sobre" className="relative scroll-mt-24 py-24 sm:py-32">
        <div className="mx-auto grid max-w-7xl gap-16 px-5 sm:px-8 lg:grid-cols-2 lg:items-center">
          <SectionHeading
            eyebrow="A barbearia"
            title="Tradição, técnica e"
            highlight="personalidade."
            text={
              settings.about ??
              "A Barbearia Barba Negra é um espaço dedicado ao cuidado masculino, onde cada atendimento é pensado para valorizar o seu estilo."
            }
          />
          <Stagger className="grid gap-4 sm:grid-cols-2">
            {[
              { icon: CalendarCheck, t: "Agendamento online", d: "Escolha serviço, profissional, dia e horário em poucos toques." },
              { icon: UserRound, t: "Seu profissional", d: "Conheça a equipe e escolha quem vai cuidar do seu visual." },
              { icon: Scissors, t: "Atenção aos detalhes", d: "Do corte ao acabamento, cada etapa feita com cuidado." },
              { icon: Star, t: "Experiência completa", d: "Ambiente pensado para você relaxar enquanto cuida do estilo." },
            ].map(({ icon: Icon, t, d }) => (
              <StaggerItem key={t} className="card p-6 transition-colors duration-500 hover:border-gold/25">
                <span className="grid h-11 w-11 place-items-center rounded-xl border border-gold/25 bg-gold/10 text-gold">
                  <Icon className="h-5 w-5" />
                </span>
                <h3 className="mt-5 font-display text-xl">{t}</h3>
                <p className="mt-2 text-sm leading-relaxed text-ash">{d}</p>
              </StaggerItem>
            ))}
          </Stagger>
        </div>
      </section>

      {/* Serviços */}
      <section id="servicos" className="relative scroll-mt-24 bg-coal py-24 sm:py-32">
        <div aria-hidden className="pointer-events-none absolute right-0 top-0 h-96 w-96 rounded-full bg-gold/[0.05] blur-3xl" />
        <div className="mx-auto max-w-7xl px-5 sm:px-8">
          <div className="flex flex-col justify-between gap-8 md:flex-row md:items-end">
            <SectionHeading eyebrow="Serviços" title="Os mais" highlight="procurados" />
            {services.length > 0 && (
              <Reveal>
                <Button href="/agendar" variant="outline">
                  Ver todos e agendar <ArrowRight className="h-4 w-4" />
                </Button>
              </Reveal>
            )}
          </div>
          {featured.length ? (
            <Stagger className="mt-14 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {featured.map((s, i) => (
                <StaggerItem key={s.id}>
                  <ServiceCard service={s} index={i} />
                </StaggerItem>
              ))}
            </Stagger>
          ) : (
            <p className="mt-14 rounded-2xl border border-dashed border-white/10 p-10 text-center text-ash">
              Nossa lista de serviços e preços será publicada em breve.
            </p>
          )}
        </div>
      </section>

      {/* Profissionais */}
      <section id="profissionais" className="scroll-mt-24 py-24 sm:py-32">
        <div className="mx-auto max-w-7xl px-5 sm:px-8">
          <div className="flex flex-col justify-between gap-8 md:flex-row md:items-end">
            <SectionHeading eyebrow="Equipe" title="Conheça nossos" highlight="profissionais" />
            {professionals.length > 3 && (
              <Reveal>
                <Button href="/profissionais" variant="outline">
                  Ver toda a equipe <ArrowRight className="h-4 w-4" />
                </Button>
              </Reveal>
            )}
          </div>
          {professionals.length ? (
            <Stagger className="mt-14 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {professionals.slice(0, 3).map((p) => (
                <StaggerItem key={p.id}>
                  <ProfessionalCard p={p} />
                </StaggerItem>
              ))}
            </Stagger>
          ) : (
            <p className="mt-14 rounded-2xl border border-dashed border-white/10 p-10 text-center text-ash">
              A apresentação da equipe será publicada em breve.
            </p>
          )}
        </div>
      </section>

      {/* Galeria */}
      <section className="bg-coal py-24 sm:py-32">
        <div className="mx-auto max-w-7xl px-5 sm:px-8">
          <div className="mb-12 flex flex-col justify-between gap-8 md:flex-row md:items-end">
            <SectionHeading eyebrow="Galeria" title="Trabalhos e" highlight="ambiente" />
            <Reveal>
              <Button href="/galeria" variant="outline">
                Abrir galeria <ArrowRight className="h-4 w-4" />
              </Button>
            </Reveal>
          </div>
          <Reveal>
            <Gallery photos={photos} limit={5} showFilters={false} />
          </Reveal>
        </div>
      </section>

      {/* Avaliações */}
      <section className="py-24 sm:py-32">
        <div className="mx-auto max-w-7xl px-5 sm:px-8">
          <SectionHeading eyebrow="Avaliações" title="O que dizem nossos" highlight="clientes" align="center" />
          {reviews.length ? (
            <Stagger className="mt-14 grid gap-5 md:grid-cols-2 lg:grid-cols-3">
              {reviews.slice(0, 6).map((r) => (
                <StaggerItem key={r.id} className="card flex flex-col p-7">
                  <Quote className="h-8 w-8 text-gold/40" />
                  <div className="mt-4 flex gap-0.5" aria-label={`${r.rating} de 5 estrelas`}>
                    {Array.from({ length: 5 }).map((_, i) => (
                      <Star key={i} className={`h-4 w-4 ${i < r.rating ? "fill-gold text-gold" : "text-smoke"}`} />
                    ))}
                  </div>
                  <p className="mt-4 flex-1 leading-relaxed text-bone/85">“{r.comment}”</p>
                  <p className="mt-6 text-sm font-semibold">
                    {r.author_name}
                    {r.source && <span className="font-normal text-ash"> · via {r.source}</span>}
                  </p>
                </StaggerItem>
              ))}
            </Stagger>
          ) : (
            <Reveal className="mx-auto mt-12 max-w-xl rounded-2xl border border-dashed border-white/10 p-10 text-center text-ash">
              As avaliações de clientes aparecerão aqui em breve.
            </Reveal>
          )}
        </div>
      </section>

      {/* Contato */}
      <section id="contato" className="relative scroll-mt-24 overflow-hidden bg-coal py-24 sm:py-32">
        <div className="mx-auto grid max-w-7xl gap-12 px-5 sm:px-8 lg:grid-cols-2">
          <div>
            <SectionHeading eyebrow="Visite-nos" title="Endereço e" highlight="contato" />
            <Stagger className="mt-10 space-y-4">
              <StaggerItem className="card flex gap-4 p-5">
                <MapPin className="mt-0.5 h-5 w-5 shrink-0 text-gold" />
                <div>
                  <p className="text-xs font-bold uppercase tracking-wider text-ash">Endereço</p>
                  <p className="mt-1">{addr ?? "Endereço será divulgado em breve."}</p>
                  {mapsHref && (
                    <a href={mapsHref} target="_blank" rel="noopener noreferrer" className="mt-2 inline-flex items-center gap-1.5 text-sm text-gold hover:text-gold-light">
                      <Navigation className="h-3.5 w-3.5" /> Como chegar
                    </a>
                  )}
                </div>
              </StaggerItem>
              {wa && (
                <StaggerItem>
                  <a href={wa} target="_blank" rel="noopener noreferrer" className="card flex gap-4 p-5 transition hover:border-gold/30">
                    <WhatsAppIcon className="mt-0.5 h-5 w-5 shrink-0 text-gold" />
                    <div>
                      <p className="text-xs font-bold uppercase tracking-wider text-ash">WhatsApp</p>
                      <p className="mt-1">{formatWhatsapp(settings.whatsapp)}</p>
                    </div>
                  </a>
                </StaggerItem>
              )}
              <StaggerItem className="card p-5">
                <p className="text-xs font-bold uppercase tracking-wider text-ash">Horário de funcionamento</p>
                {grouped.length ? (
                  <ul className="mt-3 space-y-2 text-sm">
                    {grouped.map((g) => (
                      <li key={g.label} className="flex justify-between gap-4">
                        <span className="text-bone/80">{g.label}</span>
                        <span className={g.closed ? "text-ash" : ""}>{g.value}</span>
                      </li>
                    ))}
                  </ul>
                ) : (
                  <p className="mt-1 text-ash">Horários serão divulgados em breve.</p>
                )}
              </StaggerItem>
            </Stagger>
            <Reveal className="mt-8">
              <Button href="/agendar" size="lg">
                <CalendarCheck className="h-5 w-5" /> Agendar horário
              </Button>
            </Reveal>
          </div>
          <Reveal className="relative min-h-80 overflow-hidden rounded-3xl border border-white/[0.07] bg-graphite">
            {settings.maps_embed_url ? (
              <iframe
                src={settings.maps_embed_url}
                title="Mapa de localização da barbearia"
                className="absolute inset-0 h-full w-full grayscale invert-[.92] hue-rotate-180"
                loading="lazy"
                referrerPolicy="no-referrer-when-downgrade"
              />
            ) : (
              <div className="absolute inset-0 grid place-items-center bg-[radial-gradient(circle_at_50%_40%,rgba(201,164,92,.12),transparent_60%)] p-8 text-center">
                <div>
                  <MapPin className="mx-auto h-10 w-10 text-gold" />
                  <p className="mt-4 font-display text-2xl">Mapa em breve</p>
                  <p className="mt-2 text-sm text-ash">A localização será exibida assim que o endereço for confirmado.</p>
                </div>
              </div>
            )}
          </Reveal>
        </div>
      </section>

      {/* CTA final */}
      <section className="relative overflow-hidden py-24 sm:py-28">
        <div aria-hidden className="absolute inset-0 bg-[radial-gradient(ellipse_at_center,rgba(201,164,92,.16),transparent_60%)]" />
        <Reveal className="relative mx-auto max-w-3xl px-5 text-center">
          <h2 className="font-display text-4xl font-semibold sm:text-6xl">
            Pronto para o <em className="text-gold-gradient">próximo corte?</em>
          </h2>
          <p className="mx-auto mt-5 max-w-lg text-ash">Garanta seu horário agora. Leva menos de um minuto.</p>
          <div className="mt-10 flex flex-col justify-center gap-3 sm:flex-row">
            <Button href="/agendar" size="lg">
              Agendar horário
            </Button>
            <Link href="/profissionais" className="inline-flex h-14 items-center justify-center px-6 text-sm font-semibold text-bone/80 hover:text-gold-light">
              Conheça nossos profissionais →
            </Link>
          </div>
        </Reveal>
      </section>
    </>
  );
}
