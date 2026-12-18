"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";
import { LoaderCircle, Wifi, X } from "lucide-react";
import type { CommandSettings, Output } from "@/lib/mqtt-protocol";

const SUCCESS_MESSAGE = "Wi-Fi berhasil terhubung dan tersimpan.";

type Props = {
  connected: boolean;
  operatorCode: string;
  pendingOutput: string | null;
  controlMessage: string;
  onRun: (output: Output, code: string, settings?: CommandSettings) => void;
  onRequestAccess: () => void;
  onClose: () => void;
};

export function WifiSettingsDialog({ connected, operatorCode, pendingOutput, controlMessage, onRun, onRequestAccess, onClose }: Props) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const [ssid, setSsid] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [submitted, setSubmitted] = useState(false);
  const busy = pendingOutput === "wifi-config";

  useEffect(() => {
    const dialog = dialogRef.current;
    const trigger = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    dialog?.showModal();
    const overflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => { dialog?.close(); document.body.style.overflow = overflow; trigger?.focus({ preventScroll: true }); };
  }, []);

  useEffect(() => {
    if (!submitted || busy || controlMessage !== SUCCESS_MESSAGE) return;
    const timer = window.setTimeout(() => { setPassword(""); onClose(); }, 1200);
    return () => window.clearTimeout(timer);
  }, [submitted, busy, controlMessage, onClose]);

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const cleanSsid = ssid.trim();
    const ssidBytes = new TextEncoder().encode(cleanSsid).length;
    const passwordBytes = new TextEncoder().encode(password).length;
    if (!operatorCode) { onRequestAccess(); return; }
    if (!ssidBytes || ssidBytes > 32) { setError("Nama Wi-Fi wajib diisi dan maksimal 32 byte."); return; }
    if (passwordBytes > 63 || (passwordBytes > 0 && passwordBytes < 8)) { setError("Kata sandi harus kosong untuk jaringan terbuka atau 8–63 byte."); return; }
    if (!connected) { setError("ESP32 harus terhubung ke dashboard untuk menerima pengaturan ini."); return; }
    setError("");
    setSubmitted(true);
    onRun("wifi-config", operatorCode, { ssid: cleanSsid, password });
  }

  return <dialog ref={dialogRef} aria-labelledby="wifi-settings-title" onClose={event => { if (!event.currentTarget.open) onClose(); }} onClick={event => { if (event.target === event.currentTarget) onClose(); }} className="fixed inset-0 m-auto max-h-[calc(100dvh-2rem)] w-[calc(100%-1.5rem)] max-w-md overflow-hidden rounded-md border border-[var(--line)] bg-[var(--surface)] p-0 text-[var(--ink)] backdrop:bg-black/45">
    <div className="flex max-h-[calc(100dvh-2rem)] flex-col">
      <header className="flex shrink-0 items-start justify-between gap-3 border-b border-[var(--line)] px-4 py-3">
        <div className="flex min-w-0 items-start gap-3"><Wifi aria-hidden="true" className="mt-0.5 h-4 w-4 shrink-0 text-[var(--accent)]" /><div><h2 id="wifi-settings-title" className="text-sm font-semibold sm:text-base">Jaringan Wi-Fi</h2><p className="mt-1 text-[11px] text-[var(--muted)]">{connected ? "ESP32 dapat menerima pengaturan jaringan." : "Perangkat offline · pengaturan menunggu koneksi ESP32."}</p></div></div>
        <button type="button" onClick={onClose} aria-label="Tutup pengaturan jaringan" className="-mr-2 -mt-1 flex h-11 w-11 shrink-0 items-center justify-center rounded-md hover:bg-[var(--surface-soft)]"><X aria-hidden="true" className="h-4 w-4" /></button>
      </header>
      <form className="space-y-4 overflow-y-auto p-4" onSubmit={submit}>
        <label className="block text-xs font-medium">Nama Wi-Fi (SSID)<input type="text" name="ssid" autoComplete="off" maxLength={32} value={ssid} onChange={event => { setSsid(event.target.value); setError(""); }} disabled={busy} className="mt-1.5 min-h-11 w-full rounded-md border border-[var(--line)] bg-[var(--surface)] px-3 text-sm text-[var(--ink)] placeholder:text-[var(--muted)] disabled:opacity-60" placeholder="Masukkan nama Wi-Fi" /></label>
        <label className="block text-xs font-medium">Kata sandi Wi-Fi<input type="password" name="wifi-password" autoComplete="new-password" maxLength={63} value={password} onChange={event => { setPassword(event.target.value); setError(""); }} disabled={busy} className="mt-1.5 min-h-11 w-full rounded-md border border-[var(--line)] bg-[var(--surface)] px-3 text-sm text-[var(--ink)] placeholder:text-[var(--muted)] disabled:opacity-60" placeholder="Masukkan kata sandi" /></label>
        <p className="text-[11px] leading-relaxed text-[var(--muted)]">Setelah disimpan, ESP32 akan mencoba Wi-Fi baru dan tersambung kembali ke dashboard.</p>
        {error && <p role="alert" className="rounded-md bg-[var(--warning-bg)] px-3 py-2 text-[11px] leading-relaxed text-[var(--warning-ink)]">{error}</p>}
        {submitted && controlMessage && <p role="status" className={`rounded-md px-3 py-2 text-[11px] leading-relaxed ${controlMessage === SUCCESS_MESSAGE ? "bg-[var(--positive-bg)] text-[var(--accent)]" : "bg-[var(--surface-soft)] text-[var(--muted)]"}`}>{controlMessage}</p>}
        {!connected && <p className="text-[11px] text-[var(--warning-ink)]">Tombol simpan aktif setelah ESP32 online.</p>}
        <button type="submit" disabled={!connected || Boolean(pendingOutput)} className="flex min-h-11 w-full items-center justify-center gap-2 rounded-md bg-[var(--action-bg)] px-3 text-xs font-semibold text-[var(--on-action)] disabled:bg-[var(--surface-soft)] disabled:text-[var(--muted)]">{busy && <LoaderCircle aria-hidden="true" className="h-4 w-4 animate-spin motion-reduce:animate-none" />}{busy ? "Menghubungkan…" : "Simpan & hubungkan"}</button>
      </form>
    </div>
  </dialog>;
}
