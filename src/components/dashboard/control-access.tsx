"use client";

import { useEffect, useRef } from "react";
import { Square, X } from "lucide-react";
import type { PlantProfile } from "@/lib/plant-settings";

type Props = { code: string; onCode: (value: string) => void; connected: boolean; busy: boolean; profile?: PlantProfile; message: string; onStop: () => void; onToggleAutomatic: (enabled: boolean) => void; onClose: () => void };

export function ControlAccess({ code, onCode, connected, busy, profile, message, onStop, onToggleAutomatic, onClose }: Props) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const dialog = ref.current;
    const trigger = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    const overflow = document.body.style.overflow;
    dialog?.showModal();
    document.body.style.overflow = "hidden";
    return () => { dialog?.close(); document.body.style.overflow = overflow; trigger?.focus({ preventScroll: true }); };
  }, []);
  return <dialog ref={ref} aria-labelledby="control-access-title" onCancel={onClose} onClick={event => { if (event.target === event.currentTarget) onClose(); }} className="fixed inset-0 m-auto max-h-[calc(100dvh-2rem)] w-[calc(100%-1.5rem)] max-w-sm overflow-hidden rounded-md border border-[var(--line)] bg-[var(--surface)] p-0 text-[var(--ink)] backdrop:bg-black/45">
    <div className="flex max-h-[calc(100dvh-2rem)] flex-col">
    <header className="flex shrink-0 items-center justify-between gap-3 border-b border-[var(--line)] pl-4 pr-2 py-1"><h2 id="control-access-title" className="text-sm font-semibold">Akses & status</h2><button type="button" aria-label="Tutup akses kendali" onClick={onClose} className="flex h-11 w-11 shrink-0 items-center justify-center rounded-md text-[var(--muted)] hover:bg-[var(--surface-soft)]"><X aria-hidden="true" className="h-4 w-4" /></button></header>
    <form onSubmit={event => { event.preventDefault(); onClose(); }} className="flex min-h-0 flex-col">
      <div className="min-h-0 space-y-4 overflow-y-auto overscroll-contain p-4">
      <label className="block text-xs font-medium">Kode operator<input type="password" value={code} onChange={event => onCode(event.target.value)} autoComplete="off" className="mt-2 block min-h-11 w-full rounded-md border border-[var(--line)] bg-[var(--surface)] px-3 text-base placeholder:text-xs sm:text-sm" /></label>
      <section className="border-t border-[var(--line)] pt-3" aria-label="Mode otomatis">
        <div className="flex items-center justify-between gap-4">
          <div><h3 className="text-xs font-semibold">Otomatis</h3><p className="mt-1 text-[10px] leading-relaxed text-[var(--muted)]">{profile?.mode === "automatic" ? "Kontrol manual dikunci." : connected ? "Kontrol jarak jauh tersedia." : "Menunggu koneksi perangkat."}</p></div>
          <button type="button" role="switch" aria-checked={profile?.mode === "automatic"} aria-label="Otomatis" disabled={!connected || busy || !code || !profile} onClick={() => onToggleAutomatic(profile?.mode !== "automatic")} className={`relative h-7 w-12 shrink-0 rounded-md border transition-colors disabled:cursor-not-allowed disabled:opacity-45 ${profile?.mode === "automatic" ? "border-[var(--accent)] bg-[var(--accent)]" : "border-[var(--line)] bg-[var(--surface-soft)]"}`}>
            <span className={`absolute top-1 h-5 w-5 rounded-md bg-[var(--surface)] shadow-sm transition-transform ${profile?.mode === "automatic" ? "translate-x-[22px]" : "translate-x-1"}`} />
          </button>
        </div>
        <p role="status" className="mt-2 text-[10px] leading-relaxed text-[var(--muted)]">{profile?.mode === "automatic" ? "Otomatis aktif" : !profile ? "Menunggu status tanaman dari perangkat" : connected ? "Otomatis mati · kendali jarak jauh aktif" : "Otomatis mati · menunggu koneksi"}</p>
      </section>
      <div className="border-t border-[var(--line)] pt-4"><button type="button" disabled={!connected || !code} onClick={onStop} className="inline-flex min-h-9 items-center justify-center gap-1.5 rounded-md px-2 text-[11px] font-medium text-[var(--warning-ink)] disabled:opacity-40"><Square aria-hidden="true" className="h-3 w-3" />Hentikan semua</button></div>
      {message && <p role="status" className="text-[11px] leading-relaxed text-[var(--muted)]">{message}</p>}
      </div>
      <footer className="shrink-0 border-t border-[var(--line)] px-4 py-3 pb-[max(0.75rem,env(safe-area-inset-bottom))]"><button type="submit" disabled={!code} className="ml-auto block min-h-9 w-fit rounded-md bg-[var(--action-bg)] px-4 text-[11px] font-semibold text-[var(--on-action)] disabled:bg-[var(--surface-soft)] disabled:text-[var(--muted)]">Selesai</button></footer>
    </form>
    </div>
  </dialog>;
}
