import { Header } from "@/components/site/Header";
import { Footer } from "@/components/site/Footer";
import { WhatsAppButton } from "@/components/site/WhatsAppButton";
import { getBusinessHours, getSettings } from "@/lib/data";

export const dynamic = "force-dynamic";

export default async function SiteLayout({ children }: { children: React.ReactNode }) {
  const [settings, hours] = await Promise.all([getSettings(), getBusinessHours()]);
  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "BarberShop",
    name: settings.business_name,
    description: settings.seo_description ?? settings.tagline,
    ...(settings.address && {
      address: {
        "@type": "PostalAddress",
        streetAddress: settings.address,
        addressLocality: settings.city ?? undefined,
        addressRegion: settings.state ?? undefined,
        postalCode: settings.postal_code ?? undefined,
        addressCountry: "BR",
      },
    }),
    ...(settings.phone && { telephone: `+55${settings.phone.replace(/^55/, "")}` }),
  };
  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c") }} />
      <Header name={settings.business_name} logoUrl={settings.logo_url} />
      <main id="conteudo">{children}</main>
      <Footer settings={settings} hours={hours} />
      <WhatsAppButton number={settings.whatsapp} message={settings.whatsapp_message} />
    </>
  );
}
