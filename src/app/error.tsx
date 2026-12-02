"use client";
import { LogoMark } from "@/components/site/Logo";

export default function Error({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  const config = /Supabase não configurado/.test(error.message);
  return (
    <main className="grid min-h-dvh place-items-center px-6 text-center">
      <div className="max-w-md">
        <LogoMark className="mx-auto h-16 w-16" />
        <h1 className="mt-8 font-display text-4xl">Algo deu errado</h1>
        <p className="mt-4 text-ash">
          {config ? "O banco de dados ainda não foi configurado. Consulte o README para definir as variáveis do Supabase." : "Não foi possível carregar esta página. Tente novamente em instantes."}
        </p>
        <button onClick={reset} className="mt-8 inline-flex h-12 items-center rounded-full bg-gold px-6 text-sm font-bold text-ink hover:bg-gold-light">
          Tentar novamente
        </button>
      </div>
    </main>
  );
}
