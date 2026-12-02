import type { Metadata } from "next";
import { getGallery } from "@/lib/data";
import { Gallery } from "@/components/site/Gallery";
import { Reveal } from "@/components/ui/Reveal";
import { PageHero } from "../PageHero";

export const metadata: Metadata = {
  title: "Galeria de cortes",
  description: "Galeria de cortes, barbas e ambiente da Barbearia Barba Negra.",
};

export default async function GalleryPage() {
  const photos = await getGallery();
  const hasDemo = photos.some((p) => p.is_demo);
  return (
    <>
      <PageHero eyebrow="Galeria" title="Cortes, barbas e" highlight="detalhes" text="Filtre por categoria e toque em uma foto para ampliar. Em fotos de antes e depois, arraste para comparar." />
      <section className="pb-28">
        <div className="mx-auto max-w-7xl px-5 sm:px-8">
          {hasDemo && (
            <Reveal className="mb-8 rounded-xl border border-gold/25 bg-gold/[0.06] px-5 py-4 text-sm text-gold-light">
              Algumas imagens são provisórias, apenas para demonstração, e serão substituídas pelas fotos oficiais da barbearia.
            </Reveal>
          )}
          <Gallery photos={photos} />
        </div>
      </section>
    </>
  );
}
