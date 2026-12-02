"use client";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { AnimatePresence, motion } from "framer-motion";
import { useEffect, useState } from "react";
import { CalendarDays, Clock, ExternalLink, Image as ImageIcon, LayoutDashboard, LogOut, Menu, Scissors, Settings, Star, Users, UserSquare2, X } from "lucide-react";
import { LogoMark } from "@/components/site/Logo";
import { getSupabaseBrowserClient } from "@/lib/supabase/client";
import { ToastProvider } from "./ui";

const NAV = [
  { href: "/admin", label: "Visão geral", icon: LayoutDashboard },
  { href: "/admin/agendamentos", label: "Agendamentos", icon: CalendarDays },
  { href: "/admin/profissionais", label: "Profissionais", icon: UserSquare2 },
  { href: "/admin/servicos", label: "Serviços e preços", icon: Scissors },
  { href: "/admin/horarios", label: "Horários e bloqueios", icon: Clock },
  { href: "/admin/clientes", label: "Clientes", icon: Users },
  { href: "/admin/galeria", label: "Galeria", icon: ImageIcon },
  { href: "/admin/avaliacoes", label: "Avaliações", icon: Star },
  { href: "/admin/configuracoes", label: "Configurações", icon: Settings },
];
const MOBILE = [NAV[0], NAV[1], NAV[2], NAV[4]];

export function Shell({ email, children }: { email: string; children: React.ReactNode }) {
  const path = usePathname();
  const router = useRouter();
  const [open, setOpen] = useState(false);
  useEffect(() => setOpen(false), [path]);
  const active = (h: string) => (h === "/admin" ? path === h : path.startsWith(h));

  async function logout() {
    await getSupabaseBrowserClient().auth.signOut();
    router.replace("/admin/login");
    router.refresh();
  }

  const nav = (
    <nav className="flex flex-col gap-1" aria-label="Painel">
      {NAV.map(({ href, label, icon: Icon }) => (
        <Link
          key={href}
          href={href}
          className={`relative flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm transition-colors ${active(href) ? "text-ink" : "text-bone/70 hover:bg-white/[0.04] hover:text-bone"}`}
        >
          {active(href) && <motion.span layoutId="nav-active" className="absolute inset-0 rounded-xl bg-gold" transition={{ type: "spring", stiffness: 400, damping: 34 }} />}
          <Icon className="relative h-4 w-4" />
          <span className="relative font-medium">{label}</span>
        </Link>
      ))}
    </nav>
  );

  const footer = (
    <div className="mt-auto space-y-1 border-t border-white/[0.06] pt-4 text-sm">
      <Link href="/" target="_blank" className="flex items-center gap-3 rounded-xl px-3 py-2 text-bone/70 hover:text-bone">
        <ExternalLink className="h-4 w-4" /> Ver site
      </Link>
      <button onClick={logout} className="flex w-full items-center gap-3 rounded-xl px-3 py-2 text-bone/70 hover:text-danger">
        <LogOut className="h-4 w-4" /> Sair
      </button>
      <p className="truncate px-3 pt-2 text-[11px] text-ash">{email}</p>
    </div>
  );

  return (
    <ToastProvider>
      <div className="min-h-dvh bg-ink lg:grid lg:grid-cols-[260px_1fr]">
        <aside className="sticky top-0 hidden h-dvh flex-col border-r border-white/[0.06] bg-coal p-5 lg:flex">
          <Link href="/admin" className="mb-8 flex items-center gap-3 px-2">
            <LogoMark className="h-9 w-9" />
            <span className="font-display text-lg leading-tight">Barba Negra<span className="block font-sans text-[10px] uppercase tracking-[0.3em] text-gold">Painel</span></span>
          </Link>
          {nav}
          {footer}
        </aside>

        {/* Topo mobile */}
        <header className="sticky top-0 z-40 flex items-center justify-between border-b border-white/[0.06] bg-ink/85 px-4 py-3 backdrop-blur-xl lg:hidden">
          <Link href="/admin" className="flex items-center gap-2">
            <LogoMark className="h-8 w-8" />
            <span className="font-display">Painel</span>
          </Link>
          <button onClick={() => setOpen(true)} className="grid h-10 w-10 place-items-center rounded-full border border-white/10" aria-label="Abrir menu">
            <Menu className="h-5 w-5" />
          </button>
        </header>
        <AnimatePresence>
          {open && (
            <motion.div className="fixed inset-0 z-50 bg-ink/70 backdrop-blur-sm lg:hidden" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={() => setOpen(false)}>
              <motion.aside
                className="flex h-full w-[82%] max-w-xs flex-col bg-coal p-5"
                initial={{ x: "-100%" }}
                animate={{ x: 0 }}
                exit={{ x: "-100%" }}
                transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
                onClick={(e) => e.stopPropagation()}
              >
                <div className="mb-6 flex items-center justify-between">
                  <span className="font-display text-lg">Menu</span>
                  <button onClick={() => setOpen(false)} aria-label="Fechar menu" className="grid h-9 w-9 place-items-center rounded-full hover:bg-white/5">
                    <X className="h-5 w-5" />
                  </button>
                </div>
                {nav}
                {footer}
              </motion.aside>
            </motion.div>
          )}
        </AnimatePresence>

        <main className="min-w-0 px-4 pb-28 pt-6 sm:px-8 lg:pb-12 lg:pt-10">
          <motion.div key={path} initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.4, ease: [0.22, 1, 0.36, 1] }} className="mx-auto max-w-6xl">
            {children}
          </motion.div>
        </main>

        {/* Navegação inferior mobile */}
        <nav className="fixed inset-x-0 bottom-0 z-40 grid grid-cols-4 border-t border-white/[0.07] bg-coal/95 pb-[env(safe-area-inset-bottom)] backdrop-blur-xl lg:hidden" aria-label="Atalhos">
          {MOBILE.map(({ href, label, icon: Icon }) => (
            <Link key={href} href={href} className={`flex flex-col items-center gap-1 py-2.5 text-[10px] font-medium ${active(href) ? "text-gold" : "text-ash"}`}>
              <Icon className="h-5 w-5" />
              {label.split(" ")[0]}
            </Link>
          ))}
        </nav>
      </div>
    </ToastProvider>
  );
}
