"use client";

/** Chamada às rotas /api do próprio site (sessão via cookies). */
export async function api<T = unknown>(path: string, opts: { method?: string; body?: unknown } = {}): Promise<T> {
  const isForm = opts.body instanceof FormData;
  const res = await fetch(path, {
    method: opts.method ?? "GET",
    headers: opts.body && !isForm ? { "Content-Type": "application/json" } : undefined,
    body: opts.body === undefined ? undefined : isForm ? (opts.body as FormData) : JSON.stringify(opts.body),
    cache: "no-store",
  });
  const j = await res.json().catch(() => ({}));
  if (!res.ok) {
    if (res.status === 401) window.location.href = "/admin/login";
    const details = Array.isArray(j.error?.details) ? j.error.details.map((d: { path: string; message: string }) => (d.path ? `${d.path}: ${d.message}` : d.message)) : [];
    throw new Error(j.error?.message ? [j.error.message, ...details.slice(1, 3)].join(" · ") : "Erro inesperado.");
  }
  return j.data as T;
}

export async function uploadImage(file: File, folder: "professionals" | "gallery" | "site") {
  const fd = new FormData();
  fd.append("file", file);
  fd.append("folder", folder);
  return api<{ url: string; path: string }>("/api/upload", { method: "POST", body: fd });
}
