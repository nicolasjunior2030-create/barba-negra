import Link from "next/link";
import { LogoMark } from "@/components/site/Logo";

export default function NotFound() {
  return (
    <main className="grid min-h-dvh place-items-center px-6 text-center">
      <div>
        <LogoMark className="mx-auto h-16 w-16" />
        <p className="mt-8 text-xs font-bold uppercase tracking-[0.3em] text-gold">Erro 404</p>
        <h1 className="mt-3 font-display text-5xl">Página não encontrada</h1>
        <p className="mt-4 text-ash">O endereço acessado não existe ou foi removido.</p>
        <Link href="/" className="mt-8 inline-flex h-12 items-center rounded-full bg-gold px-6 text-sm font-bold text-ink hover:bg-gold-light">
          Voltar ao início
        </Link>
      </div>
    </main>
  );
}
