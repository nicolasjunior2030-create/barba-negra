import type { Metadata, Viewport } from "next";
import { Manrope, Playfair_Display } from "next/font/google";
import { SITE_URL } from "@/lib/env";
import "./globals.css";

const playfair = Playfair_Display({
  subsets: ["latin"],
  variable: "--font-playfair",
  display: "swap",
  weight: ["500", "600", "700", "800"],
  style: ["normal", "italic"],
});
const manrope = Manrope({ subsets: ["latin"], variable: "--font-manrope", display: "swap" });

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: {
    default: "Barbearia Barba Negra — Seu estilo começa aqui",
    template: "%s | Barbearia Barba Negra",
  },
  description:
    "Barbearia Barba Negra: cortes masculinos, barba e cuidados com estilo. Conheça nossos profissionais e agende seu horário online.",
  keywords: ["barbearia", "Barba Negra", "corte masculino", "barba", "agendamento online", "barbeiro"],
  openGraph: {
    type: "website",
    locale: "pt_BR",
    siteName: "Barbearia Barba Negra",
    title: "Barbearia Barba Negra — Seu estilo começa aqui",
    description: "Agende seu horário online com os profissionais da Barbearia Barba Negra.",
  },
  robots: { index: true, follow: true },
  icons: { icon: "/icon.svg" },
};

export const viewport: Viewport = {
  themeColor: "#0a0a0b",
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="pt-BR" className={`${playfair.variable} ${manrope.variable}`}>
      <body className="min-h-dvh overflow-x-hidden">{children}</body>
    </html>
  );
}
