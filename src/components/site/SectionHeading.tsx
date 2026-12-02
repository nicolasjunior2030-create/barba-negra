import { Reveal } from "@/components/ui/Reveal";

export function SectionHeading({
  eyebrow,
  title,
  highlight,
  text,
  align = "left",
}: {
  eyebrow: string;
  title: string;
  highlight?: string;
  text?: string;
  align?: "left" | "center";
}) {
  return (
    <Reveal className={align === "center" ? "mx-auto max-w-2xl text-center" : "max-w-2xl"}>
      <span className={`eyebrow ${align === "center" ? "justify-center" : ""}`}>{eyebrow}</span>
      <h2 className="mt-5 font-display text-4xl font-semibold leading-[1.05] tracking-tight text-bone sm:text-5xl">
        {title} {highlight && <em className="text-gold-gradient font-medium">{highlight}</em>}
      </h2>
      {text && <p className="mt-5 text-base leading-relaxed text-ash sm:text-lg">{text}</p>}
    </Reveal>
  );
}
