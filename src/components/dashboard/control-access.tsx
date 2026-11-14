"use client";

import { useEffect, useRef, useState } from "react";
import { Square, X } from "lucide-react";
import type { PlantProfile } from "@/lib/plant-settings";

type Props = { code: string; onCode: (value: string) => void; connected: boolean; busy: boolean; profile?: PlantProfile; message: string; onStop: () => void; onAutomatic: (options: Pick<PlantProfile, "autoFill" | "autoPh" | "autoTds">) => void; onClose: () => void };

export function ControlAccess({ code, onCode, connected, busy, profile, message, onStop, onAutomatic, onClose }: Props) {
  const ref = useRef<HTMLDialogElement>(null);
  const [options, setOptions] = useState(() => profile && (profile.autoFill || profile.autoPh || profile.autoTds) ? { autoFill: profile.autoFill, autoPh: profile.autoPh, autoTds: profile.autoTds } : { autoFill: true, autoPh: true, autoTds: true });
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
      {profile && <details className="border-t border-[var(--line)] pt-1"><summary className="min-h-11 py-3 text-xs font-medium">Pengaturan otomatis</summary><div className="divide-y divide-[var(--line)]">{[{ key: "autoFill", label: "Isi air saat berkurang" }, { key: "autoTds", label: "Nutrisi A + B" }, { key: "autoPh", label: "Koreksi pH" }].map(item => <label key={item.key} className="flex min-h-11 items-center justify-between gap-3 text-[11px]">{item.label}<input type="checkbox" disabled={busy} checked={options[item.key as keyof typeof options]} onChange={event => setOptions({ ...options, [item.key]: event.target.checked })} className="h-4 w-4 accent-[var(--accent)]" /></label>)}</div><button type="button" disabled={!connected || busy || !code || !Object.values(options).some(Boolean)} onClick={() => onAutomatic(options)} className="ml-auto mt-2 block min-h-9 w-fit rounded-md border border-[var(--line)] px-3 text-[11px] font-medium text-[var(--accent)] disabled:opacity-40">Terapkan otomatis</button></details>}
      <div className="border-t border-[var(--line)] pt-4"><button type="button" disabled={!connected || !code} onClick={onStop} className="inline-flex min-h-9 items-center justify-center gap-1.5 rounded-md px-2 text-[11px] font-medium text-[var(--warning-ink)] disabled:opacity-40"><Square aria-hidden="true" className="h-3 w-3" />Hentikan semua</button></div>
      {message && <p role="status" className="text-[11px] leading-relaxed text-[var(--muted)]">{message}</p>}
      </div>
      <footer className="shrink-0 border-t border-[var(--line)] px-4 py-3 pb-[max(0.75rem,env(safe-area-inset-bottom))]"><button type="submit" disabled={!code} className="ml-auto block min-h-9 w-fit rounded-md bg-[var(--action-bg)] px-4 text-[11px] font-semibold text-[var(--on-action)] disabled:bg-[var(--surface-soft)] disabled:text-[var(--muted)]">Selesai</button></footer>
    </form>
    </div>
  </dialog>;
}
