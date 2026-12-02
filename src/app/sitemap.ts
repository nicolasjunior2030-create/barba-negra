import type { MetadataRoute } from "next";
import { SITE_URL } from "@/lib/env";
import { getProfessionals } from "@/lib/data";

export const dynamic = "force-dynamic";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const base: MetadataRoute.Sitemap = ["", "/agendar", "/profissionais", "/galeria"].map((p) => ({
    url: `${SITE_URL}${p}`,
    changeFrequency: "weekly",
    priority: p === "" ? 1 : 0.8,
  }));
  try {
    const pros = await getProfessionals();
    return [...base, ...pros.map((p) => ({ url: `${SITE_URL}/profissionais/${p.slug}`, changeFrequency: "monthly" as const, priority: 0.6 }))];
  } catch {
    return base;
  }
}
