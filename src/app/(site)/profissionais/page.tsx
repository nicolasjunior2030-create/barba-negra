import type { Metadata } from "next";
import { getProfessionals } from "@/lib/data";
import { ProfessionalCard } from "@/components/site/ProfessionalCard";
import { Stagger, StaggerItem } from "@/components/ui/Reveal";
import { PageHero } from "../PageHero";

export const metadata: Metadata = {
  title: "Profissionais",
  description: "Conheça os profissionais da Barbearia Barba Negra e agende com quem você preferir.",
};

export default async function ProfessionalsPage() {
  const professionals = await getProfessionals();
  return (
    <>
      <PageHero eyebrow="Equipe" title="Nossos" highlight="profissionais" text="Escolha quem vai cuidar do seu estilo. Veja especialidades, serviços e agende direto com o profissional." />
      <section className="pb-28">
        <div className="mx-auto max-w-7xl px-5 sm:px-8">
          {professionals.length ? (
            <Stagger className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {professionals.map((p) => (
                <StaggerItem key={p.id}>
                  <ProfessionalCard p={p} />
                </StaggerItem>
              ))}
            </Stagger>
          ) : (
            <p className="rounded-2xl border border-dashed border-white/10 p-10 text-center text-ash">A apresentação da equipe será publicada em breve.</p>
          )}
        </div>
      </section>
    </>
  );
}
