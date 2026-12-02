"use client";
import { Suspense, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { motion } from "framer-motion";
import { Loader2, Lock } from "lucide-react";
import { getSupabaseBrowserClient } from "@/lib/supabase/client";
import { LogoMark } from "@/components/site/Logo";
import { Button } from "@/components/ui/Button";

function LoginForm() {
  const router = useRouter();
  const next = useSearchParams().get("next");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [resetSent, setResetSent] = useState(false);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError(null);
    const { error } = await getSupabaseBrowserClient().auth.signInWithPassword({ email, password });
    setBusy(false);
    if (error) {
      setError(error.message.includes("Invalid") ? "E-mail ou senha incorretos." : "Não foi possível entrar. Tente novamente.");
      return;
    }
    router.replace(next?.startsWith("/admin") ? next : "/admin");
    router.refresh();
  }

  async function reset() {
    if (!email) return setError("Informe seu e-mail para redefinir a senha.");
    await getSupabaseBrowserClient().auth.resetPasswordForEmail(email, { redirectTo: `${window.location.origin}/admin/login` });
    setResetSent(true);
  }

  return (
    <form onSubmit={submit} className="mt-8 space-y-5">
      <div>
        <label htmlFor="email" className="label">E-mail</label>
        <input id="email" type="email" className="field" value={email} onChange={(e) => setEmail(e.target.value)} required autoComplete="username" />
      </div>
      <div>
        <label htmlFor="pass" className="label">Senha</label>
        <input id="pass" type="password" className="field" value={password} onChange={(e) => setPassword(e.target.value)} required autoComplete="current-password" />
      </div>
      {error && <p role="alert" className="rounded-xl border border-danger/30 bg-danger/10 p-3 text-sm text-danger">{error}</p>}
      {resetSent && <p className="rounded-xl border border-success/30 bg-success/10 p-3 text-sm text-success">Se o e-mail existir, enviamos um link de redefinição.</p>}
      <Button type="submit" size="lg" disabled={busy} className="w-full">
        {busy ? <Loader2 className="h-5 w-5 animate-spin" /> : <Lock className="h-4 w-4" />} Entrar
      </Button>
      <button type="button" onClick={reset} className="w-full text-center text-xs text-ash hover:text-gold">Esqueci minha senha</button>
    </form>
  );
}

export default function LoginPage() {
  return (
    <main className="grain relative grid min-h-dvh place-items-center overflow-hidden px-5">
      <div aria-hidden className="absolute left-1/2 top-[-20%] h-[60vh] w-[80vw] -translate-x-1/2 rounded-[50%] bg-[radial-gradient(closest-side,rgba(201,164,92,.18),transparent)]" />
      <motion.div initial={{ opacity: 0, y: 24 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.7, ease: [0.22, 1, 0.36, 1] }} className="card relative w-full max-w-sm p-8">
        <LogoMark className="mx-auto h-14 w-14" />
        <h1 className="mt-6 text-center font-display text-3xl">Painel administrativo</h1>
        <p className="mt-2 text-center text-sm text-ash">Barbearia Barba Negra</p>
        <Suspense>
          <LoginForm />
        </Suspense>
      </motion.div>
    </main>
  );
}
