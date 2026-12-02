"use client";
import { useEffect, useState } from "react";
import { api } from "./client";
import { Field, ImageInput, PageHeader, Spinner, useToast } from "./ui";
import type { Settings } from "@/lib/types";
import { Button } from "@/components/ui/Button";
import { maskPhone } from "@/components/booking/phone";

type F = Record<string, string>;
const TEXT_KEYS = ["business_name", "tagline", "about", "address", "neighborhood", "city", "state", "postal_code", "maps_url", "maps_embed_url", "phone", "whatsapp", "whatsapp_message", "email", "instagram", "timezone", "seo_description", "hero_image_url", "logo_url"] as const;

export function SettingsAdmin() {
  const toast = useToast();
  const [f, setF] = useState<F | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    api<Settings>("/api/settings")
      .then((s) => {
        const out: F = {};
        for (const k of TEXT_KEYS) out[k] = (s[k] as string | null) ?? "";
        out.phone = maskPhone(out.phone);
        out.whatsapp = maskPhone(out.whatsapp);
        setF(out);
      })
      .catch((e) => toast(false, e.message));
  }, [toast]);

  if (!f) return <Spinner />;
  const bind = (k: string) => ({ value: f[k], onChange: (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => setF({ ...f, [k]: e.target.value }) });

  async function save(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    const body: Record<string, string | null> = {};
    for (const k of TEXT_KEYS) body[k] = f![k].trim() === "" ? null : f![k].trim();
    body.business_name ??= "Barbearia Barba Negra";
    body.tagline ??= "";
    body.timezone ??= "America/Sao_Paulo";
    try {
      await api("/api/settings", { method: "PATCH", body });
      toast(true, "Configurações salvas.");
    } catch (err) {
      toast(false, (err as Error).message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <form onSubmit={save}>
      <PageHeader title="Configurações" text="Dados exibidos no site. Preencha somente informações confirmadas pelo proprietário." action={<Button type="submit" size="sm" disabled={busy}>{busy ? "Salvando…" : "Salvar alterações"}</Button>} />
      <div className="grid gap-6 xl:grid-cols-2">
        <section className="card space-y-4 p-5">
          <h2 className="font-display text-xl">Barbearia</h2>
          <Field label="Nome"><input className="field" {...bind("business_name")} required /></Field>
          <Field label="Frase de destaque"><input className="field" {...bind("tagline")} maxLength={120} /></Field>
          <Field label="Apresentação" hint="Texto da seção “A barbearia” na página inicial."><textarea className="field min-h-32" {...bind("about")} maxLength={3000} /></Field>
          <Field label="Descrição para Google (SEO)"><textarea className="field min-h-20" {...bind("seo_description")} maxLength={300} /></Field>
        </section>
        <section className="card space-y-4 p-5">
          <h2 className="font-display text-xl">Contato</h2>
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="WhatsApp" hint="Ativa o botão flutuante."><input className="field" inputMode="tel" placeholder="(00) 00000-0000" value={f.whatsapp} onChange={(e) => setF({ ...f, whatsapp: maskPhone(e.target.value) })} /></Field>
            <Field label="Telefone fixo"><input className="field" inputMode="tel" value={f.phone} onChange={(e) => setF({ ...f, phone: maskPhone(e.target.value) })} /></Field>
            <Field label="E-mail"><input type="email" className="field" {...bind("email")} /></Field>
            <Field label="Instagram"><input className="field" {...bind("instagram")} placeholder="@barbanegra" /></Field>
          </div>
          <Field label="Mensagem automática do WhatsApp"><textarea className="field min-h-20" {...bind("whatsapp_message")} maxLength={300} required /></Field>
        </section>
        <section className="card space-y-4 p-5">
          <h2 className="font-display text-xl">Endereço e mapa</h2>
          <Field label="Rua e número"><input className="field" {...bind("address")} /></Field>
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Bairro"><input className="field" {...bind("neighborhood")} /></Field>
            <Field label="CEP"><input className="field" {...bind("postal_code")} /></Field>
            <Field label="Cidade"><input className="field" {...bind("city")} /></Field>
            <Field label="Estado"><input className="field" {...bind("state")} placeholder="UF" /></Field>
          </div>
          <Field label="Link do Google Maps" hint="Botão “Como chegar”."><input className="field" {...bind("maps_url")} placeholder="https://maps.app.goo.gl/…" /></Field>
          <Field label="Link de incorporação do mapa" hint="Google Maps → Compartilhar → Incorporar mapa → copie apenas o endereço do src."><input className="field" {...bind("maps_embed_url")} placeholder="https://www.google.com/maps/embed?pb=…" /></Field>
        </section>
        <section className="card space-y-5 p-5">
          <h2 className="font-display text-xl">Imagens e sistema</h2>
          <ImageInput label="Foto principal (banner)" folder="site" value={f.hero_image_url || null} onChange={(u) => setF({ ...f, hero_image_url: u ?? "" })} />
          <ImageInput label="Logotipo (opcional)" folder="site" round value={f.logo_url || null} onChange={(u) => setF({ ...f, logo_url: u ?? "" })} />
          <Field label="Fuso horário"><input className="field" {...bind("timezone")} /></Field>
        </section>
      </div>
      <div className="mt-6"><Button type="submit" disabled={busy}>{busy ? "Salvando…" : "Salvar alterações"}</Button></div>
    </form>
  );
}
