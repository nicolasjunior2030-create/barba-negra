import { Reveal } from "@/components/ui/Reveal";

export function PageHero({ eyebrow, title, highlight, text }: { eyebrow: string; title: string; highlight?: string; text?: string }) {
  return (
    <section className="grain relative overflow-hidden pb-14 pt-36 sm:pt-44">
      <div aria-hidden className="absolute left-1/2 top-[-30%] -z-10 h-[60vh] w-[80vw] -translate-x-1/2 rounded-[50%] bg-[radial-gradient(closest-side,rgba(201,164,92,.16),transparent)]" />
      <div className="mx-auto max-w-7xl px-5 sm:px-8">
        <Reveal>
          <span className="eyebrow">{eyebrow}</span>
          <h1 className="mt-5 font-display text-5xl font-semibold leading-[1.02] tracking-tight sm:text-7xl">
            {title} {highlight && <em className="text-gold-gradient font-medium">{highlight}</em>}
          </h1>
          {text && <p className="mt-6 max-w-xl text-lg text-ash">{text}</p>}
        </Reveal>
      </div>
    </section>
  );
}
