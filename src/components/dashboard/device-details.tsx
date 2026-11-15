"use client";

import { useEffect, useRef, useState } from "react";
import { Check, ChevronDown, LoaderCircle, X } from "lucide-react";
import type { DeviceState, Output, CommandSettings } from "@/lib/mqtt-protocol";
import type { Reading } from "./use-telemetry";

export type DeviceInfo = { key: string; name: string; description: string; pin: string; metric: string };

const information: Record<string, { purpose: string; wiring: string[]; notes: string[] }> = {
  esp32: { purpose: "Membaca sensor, mengendalikan relay, dan mengirim data ke dashboard.", wiring: ["ADS1115: SDA GPIO21 · SCL GPIO22", "Suhu GPIO4 · pelampung GPIO27", "Pompa GPIO16 / 17 / 18 / 19 · valve GPIO15 / 2"], notes: ["Data langsung dikirim melalui MQTT; Supabase menyimpan riwayat.", "Kontrol menunggu konfirmasi ESP32. Status offline menampilkan pembacaan terakhir."] },
  ph: { purpose: "Mengukur tingkat keasaman larutan nutrisi menggunakan probe pH dan modul analog.", wiring: ["Modul pH: VCC 5V · GND bersama", "Analog → 20 kΩ → titik A0 ADS1115 → 10 kΩ → GND", "Tegangan Po dihitung dari pembacaan A0 × 3"], notes: ["Gunakan buffer 4,01; 6,86; dan 9,18 sesuai label larutan.", "Bilas probe dengan air deionisasi atau akuades di antara buffer. Jangan mengembalikan cairan bekas ke botol asal.", "Angka stabil tidak membuktikan probe terendam atau buffer yang dipakai sudah benar."] },
  tds: { purpose: "Mengukur kepekatan zat terlarut. Hasil ppm bergantung pada skala dan kalibrasi larutan standar.", wiring: ["TDS (+) → 3V3 bersama", "TDS (−) → GND bersama", "TDS (A) → ADS1115 A1"], notes: ["Gunakan larutan standar 500 dan 1.000 ppm sesuai skala alat.", "Suhu air dipakai untuk kompensasi pembacaan. Sensor suhu harus terbaca saat kalibrasi.", "TDS rendah tidak bisa membuktikan probe berada di luar air."] },
  temperature: { purpose: "Mengukur suhu air tandon dengan probe DS18B20.", wiring: ["Modul VCC → 3V3 · GND → GND bersama", "Modul DAT → GPIO4 (D4)"], notes: ["Celupkan bagian probe tahan air; jaga konektor dan modul tetap kering.", "Suhu digunakan sebagai masukan kompensasi TDS. Nilai tidak tersedia jika sensor terputus."] },
  relay: { purpose: "Mengaktifkan empat pompa dosis serta katup air masuk dan keluar.", wiring: ["IN5 → GPIO16 · Nutrisi A", "IN6 → GPIO17 · Nutrisi B", "IN7 → GPIO18 · pH Up", "IN8 → GPIO19 · pH Down", "IN1 → GPIO15 · Isi air", "IN2 → GPIO2 · Kurangi air"], notes: ["Perintah manual menjalankan pulsa 2 detik dan menunggu konfirmasi perangkat.", "Pompa dan pengisian otomatis dikunci selama kalibrasi web.", "Gunakan catu daya sesuai beban pompa. GPIO ESP32 hanya mengirim sinyal kontrol relay."] },
};

type Props = {
  operatorCode: string;
  onRequestAccess: () => void;
  device: DeviceInfo;
  reading: Reading | null;
  connected: boolean;
  deviceState: DeviceState | null;
  pendingOutput: string | null;
  controlMessage: string;
  onRun: (output: Output, code: string, settings?: CommandSettings) => void;
  onClose: () => void;
};

export function DeviceDetails({ device, reading, connected, deviceState, pendingOutput, controlMessage, onRun, onClose, operatorCode: code, onRequestAccess }: Props) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const [selected, setSelected] = useState(device.key === "ph" ? 1 : 0);
  const [referencePpm, setReferencePpm] = useState("");
  const [confirmed, setConfirmed] = useState(false);
  const [resetConfirm, setResetConfirm] = useState(false);
  const [requested, setRequested] = useState(false);
  const [view, setView] = useState("calibration");
  const isPh = device.key === "ph";
  const calibratable = isPh || device.key === "tds";
  const info = information[device.key];
  const calibration = reading?.calibration;
  const active = connected && deviceState?.calibrationActive === true;
  const stable = active && Boolean(isPh ? calibration?.phStable : calibration?.tdsStable);
  const points = isPh ? ["4,01", "6,86", "9,18"] : ["500", "1.000", "Air keran"];
  const commands: Output[] = isPh ? ["cal-ph401", "cal-ph686", "cal-ph918"] : ["cal-tds500", "cal-tds1000", "cal-tdsref"];
  const saved = isPh ? calibration?.ph : [...(calibration?.tds ?? [null, null]), calibration?.tdsReferenceVoltage ?? null];
  const voltage = isPh ? calibration?.phVoltage : calibration?.tdsVoltage;
  const signalInvalid = voltage == null || voltage <= 0;
  const calibrationIssue = !connected ? "Perangkat belum terhubung." : !calibration ? "Data kalibrasi belum diterima." : voltage == null ? "Pembacaan sensor belum tersedia." : voltage <= 0 ? `Sinyal ${isPh ? "pH" : "TDS"} belum valid. Periksa sambungan ${isPh ? "A0" : "A1"} dan GND.` : null;
  const referenceInvalid = !isPh && selected === 2 && (!Number.isFinite(Number(referencePpm)) || Number(referencePpm) <= 0 || Number(referencePpm) >= 500);
  const captureReady = active && (isPh ? (calibration?.phReady ?? calibration?.phStable) === true : stable);
  const busy = Boolean(pendingOutput);
  const unavailable = !connected || !calibration || busy;
  const referenceUnsupported = !isPh && selected === 2 && calibration?.tdsModel !== "tap-reference-input-v4";
  function run(output: Output) { if (!code) { onRequestAccess(); return; } setRequested(true); setConfirmed(false); setResetConfirm(false); onRun(output, code, output === "cal-tdsref" ? { referencePpm: Number(referencePpm) } : undefined); }

  useEffect(() => {
    const dialog = dialogRef.current;
    const trigger = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    dialog?.showModal();
    const overflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => { dialog?.close(); document.body.style.overflow = overflow; trigger?.focus({ preventScroll: true }); };
  }, []);

  return <dialog ref={dialogRef} aria-labelledby="device-detail-title" onClose={event => { if (!event.currentTarget.open) onClose(); }} onClick={event => { if (event.target === event.currentTarget) onClose(); }} className={`fixed inset-0 m-auto max-h-[calc(100dvh-2rem)] w-[calc(100%-1.5rem)] max-w-lg overflow-hidden rounded-md border border-[var(--line)] bg-[var(--surface)] p-0 text-[var(--ink)] backdrop:bg-black/45 ${calibratable ? "h-[min(calc(100dvh-2rem),28rem)]" : ""}`}>
    <div className="flex h-full max-h-[calc(100dvh-2rem)] flex-col">
      <header className="flex shrink-0 items-start justify-between gap-3 border-b border-[var(--line)] px-4 py-2">
        <div className="min-w-0"><h2 id="device-detail-title" className="text-sm font-semibold sm:text-base">{device.name}</h2><p className="mt-2 flex flex-wrap items-center gap-2 text-[11px] sm:text-xs"><strong className="font-medium tabular-nums">{device.metric}</strong><span className="text-[var(--muted)]">{connected ? "Langsung · Online" : "Data terakhir · Offline"}</span></p></div>
        <button type="button" onClick={onClose} aria-label="Tutup detail perangkat" className="-mr-2 -mt-1 flex h-11 w-11 shrink-0 items-center justify-center rounded-md hover:bg-[var(--surface-soft)]"><X aria-hidden="true" className="h-4 w-4" /></button>
      </header>
      {calibratable && <nav aria-label="Menu detail sensor" className="grid shrink-0 grid-cols-3 border-b border-[var(--line)] px-3">{[{ id: "calibration", label: "Kalibrasi" }, { id: "saved", label: "Tersimpan" }, { id: "info", label: "Informasi" }].map(item => <button key={item.id} type="button" aria-pressed={view === item.id} onClick={() => setView(item.id)} className={`min-h-11 border-b-2 px-1 text-[11px] font-medium transition-colors sm:text-xs ${view === item.id ? "border-[var(--accent)] text-[var(--accent)]" : "border-transparent text-[var(--muted)] hover:text-[var(--ink)]"}`}>{item.label}</button>)}</nav>}
      <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain p-4">
        {calibratable && <>
          <section hidden={view !== "calibration"} aria-label={`Kalibrasi ${device.name}`} className="space-y-3">
            {referenceUnsupported && !calibrationIssue && <p role="status" className="text-[11px] text-[var(--muted)]">Perbarui program perangkat untuk menyimpan acuan air keran.</p>}
            {calibrationIssue && <p role="status" className="rounded-md bg-[var(--warning-bg)] px-3 py-2 text-[11px] leading-relaxed text-[var(--warning-ink)]">{calibrationIssue}</p>}
            <fieldset disabled={busy}><legend className="mb-1.5 text-[11px] font-medium sm:text-xs">{isPh ? "Buffer pH" : "Larutan TDS (ppm)"}</legend><div className="flex gap-2">{points.map((point, index) => <button type="button" key={point} aria-pressed={selected === index} onClick={() => { setSelected(index); setConfirmed(false); }} className={`min-h-11 flex-1 rounded-md border px-2 text-xs ${selected === index ? "border-[var(--accent)] bg-[var(--positive-bg)] font-semibold text-[var(--accent)]" : "border-[var(--line)] text-[var(--muted)]"}`}>{point}</button>)}</div></fieldset>
            {!isPh && selected === 2 && <label className="block text-[11px] font-medium">Hasil alat genggam (ppm)<input type="number" inputMode="decimal" min="0.01" max="499.99" step="any" value={referencePpm} disabled={busy} onChange={event => { setReferencePpm(event.target.value); setConfirmed(false); }} className="mt-1.5 min-h-11 w-full rounded-md border border-[var(--line)] bg-[var(--surface)] px-3 text-base text-[var(--ink)]" /></label>}
            <button type="button" aria-haspopup="dialog" onClick={onRequestAccess} className="flex min-h-11 w-full items-center justify-end text-[11px] font-medium text-[var(--accent)]">Akses & status</button>
            {calibration && <div className="flex items-center justify-between gap-3 border-y border-[var(--line)] py-3"><div><p className="text-[10px] text-[var(--muted)]">{isPh ? "Tegangan Po · A0 × 3" : "Tegangan A1"}</p><strong className="mt-1 block text-base tabular-nums">{voltage == null ? "—" : voltage.toFixed(4)} V</strong></div><span className={`text-[11px] font-medium ${stable ? "text-[var(--accent)]" : "text-[var(--muted)]"}`}>{signalInvalid ? "Periksa sambungan" : isPh && captureReady ? "Siap disimpan" : stable ? "Stabil · siap disimpan" : active ? "Menunggu stabil…" : "Pembacaan langsung"}</span></div>}
            {active ? <>
              <label className="flex min-h-11 items-center gap-2 text-[11px] leading-relaxed"><input type="checkbox" checked={confirmed} onChange={event => setConfirmed(event.target.checked)} className="h-4 w-4 shrink-0 accent-[var(--accent)]" /><span>Probe sudah di {!isPh && selected === 2 ? "air keran yang sama dengan pengukuran alat genggam" : <>{isPh ? "buffer pH" : "larutan"} {points[selected]}{isPh ? "" : " ppm"}</>}.</span></label>
            </> : null}
            {isPh && active && calibration?.phResetSupported && <div className="flex flex-wrap items-center justify-end gap-3 text-[11px]">{resetConfirm ? <><span className="text-[var(--muted)]">Hapus tiga titik pH? TDS tetap tersimpan.</span><button type="button" disabled={busy} onClick={() => setResetConfirm(false)} className="min-h-9 px-2">Batal</button><button type="button" disabled={unavailable} onClick={() => run("cal-phreset")} className="min-h-9 rounded-md bg-[var(--action-bg)] px-3 font-medium text-[var(--on-action)] disabled:opacity-40">Hapus titik pH</button></> : <button type="button" disabled={busy} onClick={() => setResetConfirm(true)} className="min-h-9 font-medium text-[var(--accent)] disabled:opacity-40">Ulang kalibrasi pH</button>}</div>}
            {requested && <p role="status" className="text-[11px] leading-relaxed text-[var(--muted)]">{controlMessage || "Menunggu konfirmasi ESP32…"}</p>}
          </section>
          <section hidden={view !== "saved"} aria-label="Titik kalibrasi tersimpan"><h3 className="text-xs font-semibold sm:text-sm">Titik tersimpan</h3><dl className="mt-3 divide-y divide-[var(--line)]">{points.map((point, index) => <div key={point} className="flex items-center justify-between gap-3 py-3 text-xs"><dt>{isPh ? "pH" : "TDS"} {point}{isPh ? "" : index === 2 ? calibration?.tdsReferencePpm != null ? ` · ${calibration.tdsReferencePpm} ppm` : "" : " ppm"}</dt><dd className="flex items-center gap-1.5 tabular-nums text-[var(--muted)]">{saved?.[index] != null && <Check aria-hidden="true" className="h-3.5 w-3.5 text-[var(--accent)]" />}{!calibration ? "Belum diterima" : saved?.[index] == null ? "Belum disimpan" : `${saved[index]!.toFixed(4)} V`}</dd></div>)}</dl></section>
        </>}
        <section hidden={calibratable && view !== "info"} aria-label="Informasi komponen" className="space-y-4 text-[11px] leading-relaxed sm:text-xs"><p className="text-[var(--muted)]">{info.purpose}</p><div><h3 className="font-semibold">Pemasangan</h3><ul className="mt-2 divide-y divide-[var(--line)] text-[var(--muted)]">{info.wiring.map(line => <li key={line} className="py-2">{line}</li>)}</ul></div><details><summary className="flex min-h-11 list-none items-center justify-between font-medium">Perawatan & catatan<ChevronDown aria-hidden="true" className="h-3.5 w-3.5" /></summary><div className="space-y-2 text-[var(--muted)]">{info.notes.map(note => <p key={note}>{note}</p>)}</div></details></section>
      </div>
      {calibratable && view === "calibration" && <footer className="flex shrink-0 items-center justify-between gap-3 border-t border-[var(--line)] px-4 py-3 pb-[max(0.75rem,env(safe-area-inset-bottom))]">
        {active && <button type="button" disabled={unavailable} onClick={() => run("cal-end")} className="min-h-9 text-[11px] font-medium text-[var(--accent)] disabled:opacity-40">Selesai kalibrasi</button>}
        <button type="button" disabled={unavailable || referenceUnsupported || signalInvalid || (active && (!captureReady || !confirmed || referenceInvalid))} onClick={() => run(active ? commands[selected] : "cal-start")} className="ml-auto flex min-h-9 w-fit items-center justify-center gap-1.5 rounded-md bg-[var(--action-bg)] px-3 text-[11px] font-semibold text-[var(--on-action)] disabled:bg-[var(--surface-soft)] disabled:text-[var(--muted)]">{busy && pendingOutput?.startsWith("cal-") && <LoaderCircle aria-hidden="true" className="h-3.5 w-3.5 animate-spin motion-reduce:animate-none" />}{active ? !isPh && selected === 2 ? "Simpan acuan keran" : `Simpan titik ${points[selected]}${isPh ? "" : " ppm"}` : "Mulai kalibrasi"}</button>
      </footer>}
    </div>
  </dialog>;
}
