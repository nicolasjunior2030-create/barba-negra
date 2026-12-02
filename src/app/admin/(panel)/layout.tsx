import { redirect } from "next/navigation";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { Shell } from "@/components/admin/Shell";
import { LogoMark } from "@/components/site/Logo";

export const dynamic = "force-dynamic";

export default async function PanelLayout({ children }: { children: React.ReactNode }) {
  const supabase = await createSupabaseServerClient();
  const { data } = await supabase.auth.getUser();
  if (!data.user) redirect("/admin/login");
  const { data: isAdmin } = await supabase.rpc("is_admin");
  if (!isAdmin) {
    return (
      <main className="grid min-h-dvh place-items-center px-6 text-center">
        <div className="max-w-md">
          <LogoMark className="mx-auto h-14 w-14" />
          <h1 className="mt-6 font-display text-3xl">Acesso restrito</h1>
          <p className="mt-3 text-ash">
            O usuário <strong className="text-bone">{data.user.email}</strong> não está cadastrado como administrador. Veja no README como liberar o acesso.
          </p>
          <a href="/admin/login" className="mt-6 inline-block text-sm text-gold">Entrar com outra conta</a>
        </div>
      </main>
    );
  }
  return <Shell email={data.user.email ?? ""}>{children}</Shell>;
}
