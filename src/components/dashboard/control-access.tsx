"use client";

import { useEffect, useRef } from "react";
import { Square, X } from "lucide-react";
import type { PlantProfile, PlantState } from "@/lib/plant-settings";

type Props = { code: string; onCode: (value: string) => void; connected: boolean; busy: boolean; profile?: PlantProfile; plants?: PlantState; message: string; onStop: () => void; onToggleAutomatic: (enabled: boolean) => void; onClose: () => void };

export function ControlAccess({ code, onCode, connected, busy, profile, plants, message, onStop, onToggleAutomatic, onClose }: Props) {
  const automaticArmed = profile?.mode === "automatic" && plants?.armed === true;
  const automaticPaused = profile?.mode === "automatic" && !automaticArmed;
  const modeLabel = !connected ? "Perangkat offline" : !profile ? "Menunggu data tanaman" : automaticArmed ? "Otomatis aktif" : automaticPaused ? "Mode otomatis dijeda" : "Mode manual aktif";
  const modeDetail = !connected ? "Sambungkan perangkat untuk mengubah mode." : !profile ? "Data mode akan muncul setelah perangkat terhubung." : automaticArmed ? plants?.reason || "Sistem memantau sensor dan bekerja saat perlu." : automaticPaused ? "Kalibrasi atau perintah berhenti menjeda kerja otomatis. Aktifkan sakelar untuk menjalankan kembali." : "Pompa otomatis mati. Kendali manual tersedia.";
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
          <div className="min-w-0 flex-1"><h3 className="text-xs font-semibold">Mode Otomatis</h3><p className="mt-1 text-[10px] font-medium leading-relaxed text-[var(--accent)]">{modeLabel}</p></div>
          <button type="button" role="switch" aria-checked={automaticArmed} aria-label="Otomatis" disabled={!connected || busy || !code || !profile} onClick={() => onToggleAutomatic(!automaticArmed)} className={`relative inline-flex h-7 w-12 shrink-0 items-center rounded-md border transition-colors disabled:cursor-not-allowed disabled:opacity-45 ${automaticArmed ? "border-[var(--accent)] bg-[var(--accent)]" : "border-[var(--line)] bg-[var(--surface-soft)]"}`}>
            <span className={`absolute left-1 h-5 w-5 rounded-md bg-[var(--surface)] shadow-sm transition-transform ${automaticArmed ? "translate-x-6" : "translate-x-0"}`} />
          </button>
        </div>
        <p role="status" className="mt-2 text-[10px] leading-relaxed text-[var(--muted)]">{modeDetail}</p>
        {automaticPaused && <button type="button" disabled={!connected || busy || !code} onClick={() => onToggleAutomatic(false)} className="mt-2 min-h-9 rounded-md px-2 text-xs font-semibold text-[var(--accent)] disabled:opacity-40">Gunakan manual</button>}

      </section>
      <div className="border-t border-[var(--line)] pt-4"><button type="button" disabled={!connected || !code} onClick={onStop} className="inline-flex min-h-9 items-center justify-center gap-1.5 rounded-md px-2 text-[11px] font-medium text-[var(--warning-ink)] disabled:opacity-40"><Square aria-hidden="true" className="h-3 w-3" />Hentikan semua</button></div>
      {message && <p role="status" className="text-[11px] leading-relaxed text-[var(--muted)]">{message}</p>}
      </div>
      <footer className="shrink-0 border-t border-[var(--line)] px-4 py-3 pb-[max(0.75rem,env(safe-area-inset-bottom))]"><button type="submit" disabled={!code} className="ml-auto block min-h-9 w-fit rounded-md bg-[var(--action-bg)] px-4 text-[11px] font-semibold text-[var(--on-action)] disabled:bg-[var(--surface-soft)] disabled:text-[var(--muted)]">Selesai</button></footer>
    </form>
    </div>
  </dialog>;
}
