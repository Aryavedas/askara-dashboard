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
  relay: { purpose: "Mengaktifkan empat pompa dosis serta katup air masuk dan keluar.", wiring: ["IN5 → GPIO16 · Nutrisi A", "IN6 → GPIO17 · Nutrisi B", "IN7 → GPIO18 · pH Up", "IN8 → GPIO19 · pH Down", "IN1 → GPIO15 · Isi air", "IN2 → GPIO2 · Kurangi air"], notes: ["Tombol Nutrisi AB Mix menyalakan pompa A dan B bersamaan. Tombol yang sama menghentikan keduanya. Katup juga berhenti saat batas pelampung tercapai.", "Mode otomatis menjalankan pompa A dan B bersamaan selama 3 menit, mencampur larutan, lalu mengukur ulang.", "Gunakan catu daya sesuai beban pompa. GPIO ESP32 hanya mengirim sinyal kontrol relay."] },
  level: { purpose: "Membaca posisi pelampung untuk menghentikan isi air saat tandon penuh dan mencegah pompa berjalan saat tandon rendah.", wiring: ["Kabel pelampung → GPIO27", "Satu posisi kalibrasi saat tandon penuh", "Satu posisi kalibrasi saat tandon rendah/kosong"], notes: ["Kalibrasi dilakukan dari web dan disimpan di ESP32.", "Mode otomatis baru aktif setelah kedua posisi terbaca berbeda.", "Jika posisi penuh dan rendah terbaca sama, periksa gerak dan sambungan pelampung."] },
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
  const [referencePpm, setReferencePpm] = useState(() => reading?.calibration?.tdsReferencePpm != null ? String(reading.calibration.tdsReferencePpm) : "294");
  const [tdsMode, setTdsMode] = useState<"one" | "three">(() => reading?.calibration?.tdsModel === "field-one-point-v1" ? "one" : "three");
  const [confirmed, setConfirmed] = useState(false);
  const [resetConfirm, setResetConfirm] = useState(false);
  const [levelResetConfirm, setLevelResetConfirm] = useState(false);
  const [requested, setRequested] = useState(false);
  const [view, setView] = useState("calibration");
  const isPh = device.key === "ph";
  const isLevel = device.key === "level";
  const floatRaw = deviceState?.floatRaw ?? -1;
  const fullRaw = deviceState?.levelFullRaw ?? -1;
  const lowRaw = deviceState?.levelLowRaw ?? -1;
  const calibratable = isPh || device.key === "tds" || isLevel;
  const info = information[device.key];
  const calibration = reading?.calibration;
  const active = connected && deviceState?.calibrationActive === true;
  const stable = active && Boolean(isPh ? calibration?.phStable : calibration?.tdsStable);
  const points = isPh ? ["4,01", "6,86", "9,18"] : isLevel ? [] : tdsMode === "one" ? ["Air keran"] : ["500", "1.000", "Air keran"];
  const commands: Output[] = isPh ? ["cal-ph401", "cal-ph686", "cal-ph918"] : ["cal-tds500", "cal-tds1000", "cal-tdsref"];
  const saved = isPh ? calibration?.ph : calibration?.tds;
  const voltage = isPh ? calibration?.phVoltage : calibration?.tdsVoltage;
  const signalInvalid = !isLevel && (voltage == null || voltage <= 0);
  const calibrationIssue = isLevel ? !connected ? "Perangkat belum terhubung." : floatRaw < 0 ? "Pembacaan pelampung belum tersedia." : null : !connected ? "Perangkat belum terhubung." : !calibration ? "Data kalibrasi belum diterima." : voltage == null ? "Pembacaan sensor belum tersedia." : voltage <= 0 ? `Sinyal ${isPh ? "pH" : "TDS"} belum valid. Periksa sambungan ${isPh ? "A0" : "A1"} dan GND.` : null;
  const referenceInvalid = !isPh && !isLevel && tdsMode === "three" && selected === 2 && (!Number.isFinite(Number(referencePpm)) || Number(referencePpm) < 0.01 || Number(referencePpm) >= 500);
  const captureReady = active && (isLevel || (isPh ? (calibration?.phReady ?? calibration?.phStable) === true : stable));
  const busy = Boolean(pendingOutput);
  const unavailable = !connected || (!isLevel && !calibration) || busy;
  const onePointUnsupported = !isPh && !isLevel && tdsMode === "one" && calibration?.tdsOnePointSupported !== true;
  function run(output: Output) { if (!code) { onRequestAccess(); return; } setRequested(true); setConfirmed(false); setResetConfirm(false); onRun(output, code, output === "cal-tdsref" || output === "cal-tds-one" ? { referencePpm: Number(referencePpm) } : undefined); }
  function chooseTdsMode(mode: "one" | "three") {
    setTdsMode(mode); setSelected(0); setConfirmed(false);
    const activeMode = calibration?.tdsModel === "field-one-point-v1" ? "one" : "three";
    if (mode !== activeMode) run(mode === "one" ? "tds-mode-one" : "tds-mode-three");
  }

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
      {calibratable && <nav aria-label="Menu detail sensor" className="grid shrink-0 grid-cols-3 border-b border-[var(--line)] px-3">{[{ id: "calibration", label: "Kalibrasi" }, { id: "saved", label: isLevel ? "Status" : "Tersimpan" }, { id: "info", label: "Informasi" }].map(item => <button key={item.id} type="button" aria-pressed={view === item.id} onClick={() => setView(item.id)} className={`min-h-11 border-b-2 px-1 text-[11px] font-medium transition-colors sm:text-xs ${view === item.id ? "border-[var(--accent)] text-[var(--accent)]" : "border-transparent text-[var(--muted)] hover:text-[var(--ink)]"}`}>{item.label}</button>)}</nav>}
      <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain p-4">
        {isLevel && <>
          <section hidden={view !== "calibration"} aria-label="Kalibrasi pelampung" className="space-y-3">
            {calibrationIssue && <p role="status" className="rounded-md bg-[var(--warning-bg)] px-3 py-2 text-[11px] text-[var(--warning-ink)]">{calibrationIssue}</p>}
            <div className="flex items-center justify-between border-y border-[var(--line)] py-3"><div><p className="text-[10px] text-[var(--muted)]">Pembacaan GPIO27</p><strong className="mt-1 block text-base">{deviceState?.floatRaw === 0 ? "LOW" : deviceState?.floatRaw === 1 ? "HIGH" : "—"}</strong></div><span className="text-[11px] font-medium text-[var(--accent)]">{deviceState?.waterLevel ?? "Belum dikalibrasi"}</span></div>
            <p className="text-[11px] leading-relaxed text-[var(--muted)]">Simpan dua posisi pelampung supaya ESP32 tahu kapan tandon penuh dan kapan air rendah.</p>
            {active && <div className="grid grid-cols-2 gap-2"><button type="button" disabled={busy || !captureReady || floatRaw < 0 || floatRaw === lowRaw} onClick={() => run("cal-level-full")} className="min-h-10 rounded-md border border-[var(--line)] px-2 text-[11px] font-medium disabled:opacity-45">Simpan posisi penuh</button><button type="button" disabled={busy || !captureReady || floatRaw < 0 || floatRaw === fullRaw} onClick={() => run("cal-level-low")} className="min-h-10 rounded-md border border-[var(--line)] px-2 text-[11px] font-medium disabled:opacity-45">Simpan posisi rendah</button></div>}
            {active && <div className="flex justify-end text-[10px]">{levelResetConfirm ? <><button type="button" disabled={busy} onClick={() => setLevelResetConfirm(false)} className="min-h-8 px-2">Batal</button><button type="button" disabled={busy} onClick={() => { run("cal-level-reset"); setLevelResetConfirm(false); }} className="min-h-8 px-2 font-medium text-[var(--warning-ink)]">Hapus titik</button></> : <button type="button" disabled={busy} onClick={() => setLevelResetConfirm(true)} className="min-h-8 px-2 text-[var(--muted)]">Ulang kalibrasi</button>}</div>}
            {requested && <p role="status" className="text-[11px] leading-relaxed text-[var(--muted)]">{controlMessage || "Menunggu konfirmasi ESP32…"}</p>}
          </section>
          <section hidden={view !== "saved"} aria-label="Status kalibrasi pelampung"><h3 className="text-xs font-semibold">Status posisi</h3><dl className="mt-2 divide-y divide-[var(--line)] text-xs"><div className="flex justify-between py-3"><dt>Posisi penuh</dt><dd className="tabular-nums text-[var(--muted)]">{deviceState?.levelFullRaw === 0 ? "LOW" : deviceState?.levelFullRaw === 1 ? "HIGH" : "Belum disimpan"}</dd></div><div className="flex justify-between py-3"><dt>Posisi rendah</dt><dd className="tabular-nums text-[var(--muted)]">{deviceState?.levelLowRaw === 0 ? "LOW" : deviceState?.levelLowRaw === 1 ? "HIGH" : "Belum disimpan"}</dd></div><div className="flex justify-between py-3"><dt>Kalibrasi</dt><dd className="font-medium text-[var(--accent)]">{deviceState?.levelCalibrated ? "Siap" : "Belum lengkap"}</dd></div></dl></section>
        </>}
        {(isPh || device.key === "tds") && <>
          <section hidden={view !== "calibration"} aria-label={`Kalibrasi ${device.name}`} className="space-y-3">
            {onePointUnsupported && !calibrationIssue && <p role="status" className="text-[11px] text-[var(--muted)]">Perbarui program ESP32 untuk memakai kalibrasi 1 titik dari web.</p>}
            {calibrationIssue && <p role="status" className="rounded-md bg-[var(--warning-bg)] px-3 py-2 text-[11px] leading-relaxed text-[var(--warning-ink)]">{calibrationIssue}</p>}
            {isPh ? <fieldset disabled={busy}><legend className="mb-1.5 text-[11px] font-medium sm:text-xs">Buffer pH</legend><div className="flex gap-2">{points.map((point, index) => <button type="button" key={point} aria-pressed={selected === index} onClick={() => { setSelected(index); setConfirmed(false); }} className={`min-h-11 flex-1 rounded-md border px-2 text-xs ${selected === index ? "border-[var(--accent)] bg-[var(--positive-bg)] font-semibold text-[var(--accent)]" : "border-[var(--line)] text-[var(--muted)]"}`}>{point}</button>)}</div></fieldset> : <fieldset disabled={busy || active}><legend className="mb-1.5 text-[11px] font-medium sm:text-xs">Cara kalibrasi TDS</legend><div className="flex gap-2"><button type="button" aria-pressed={tdsMode === "one"} onClick={() => chooseTdsMode("one")} className={`min-h-10 flex-1 rounded-md border px-2 text-[11px] ${tdsMode === "one" ? "border-[var(--accent)] bg-[var(--positive-bg)] font-semibold text-[var(--accent)]" : "border-[var(--line)] text-[var(--muted)]"}`}>1 titik · air keran</button><button type="button" aria-pressed={tdsMode === "three"} onClick={() => chooseTdsMode("three")} className={`min-h-10 flex-1 rounded-md border px-2 text-[11px] ${tdsMode === "three" ? "border-[var(--accent)] bg-[var(--positive-bg)] font-semibold text-[var(--accent)]" : "border-[var(--line)] text-[var(--muted)]"}`}>3 titik · standar + air keran</button></div></fieldset>}
            {!isPh && tdsMode === "three" && <fieldset disabled={busy}><legend className="mb-1.5 mt-2 text-[11px] font-medium sm:text-xs">Pilih titik TDS</legend><div className="flex gap-2">{points.map((point, index) => <button type="button" key={point} aria-pressed={selected === index} onClick={() => { setSelected(index); setConfirmed(false); }} className={`min-h-10 flex-1 rounded-md border px-2 text-xs ${selected === index ? "border-[var(--accent)] bg-[var(--positive-bg)] font-semibold text-[var(--accent)]" : "border-[var(--line)] text-[var(--muted)]"}`}>{point === "Air keran" ? point : `${point} ppm`}</button>)}</div></fieldset>}
            {!isPh && tdsMode === "one" && <p className="rounded-md bg-[var(--positive-bg)] px-3 py-2 text-[11px] leading-relaxed text-[var(--ink)]">Mode 1 titik memakai data air keran yang sudah tersimpan: {calibration?.tdsReferencePpm?.toLocaleString("id-ID") ?? "—"} ppm · {calibration?.tdsReferenceVoltage != null ? `${calibration.tdsReferenceVoltage.toFixed(4)} V` : "tegangan belum tersedia"}. Data 3 titik tetap disimpan.</p>}
            {!isPh && tdsMode === "three" && selected === 2 && <label className="block text-[11px] font-medium">Nilai meter air keran (ppm)<input type="number" inputMode="decimal" min="0.01" max="499.99" step="any" value={referencePpm} disabled={busy} onChange={event => { setReferencePpm(event.target.value); setConfirmed(false); }} className="mt-1.5 min-h-11 w-full rounded-md border border-[var(--line)] bg-[var(--surface)] px-3 text-base text-[var(--ink)]" /></label>}
            <button type="button" aria-haspopup="dialog" onClick={onRequestAccess} className="flex min-h-11 w-full items-center justify-end text-[11px] font-medium text-[var(--accent)]">Akses & status</button>
            {calibration && <div className="flex items-center justify-between gap-3 border-y border-[var(--line)] py-3"><div><p className="text-[10px] text-[var(--muted)]">{isPh ? "Tegangan Po · A0 × 3" : "Tegangan A1"}</p><strong className="mt-1 block text-base tabular-nums">{voltage == null ? "—" : voltage.toFixed(4)} V</strong></div><span className={`text-[11px] font-medium ${stable ? "text-[var(--accent)]" : "text-[var(--muted)]"}`}>{signalInvalid ? "Periksa sambungan" : isPh && captureReady ? "Siap disimpan" : stable ? "Stabil · siap disimpan" : active ? "Menunggu stabil…" : "Pembacaan langsung"}</span></div>}
            {active ? <>
              <label className="flex min-h-11 items-center gap-2 text-[11px] leading-relaxed"><input type="checkbox" checked={confirmed} onChange={event => setConfirmed(event.target.checked)} className="h-4 w-4 shrink-0 accent-[var(--accent)]" /><span>{isPh ? <>Probe sudah berada di buffer pH {points[selected]}.</> : tdsMode === "one" ? "Probe ESP32 dan meter genggam membaca sampel air yang sama." : <>Probe sudah berada di larutan TDS {points[selected]} ppm.</>}</span></label>
            </> : null}
            {isPh && active && calibration?.phResetSupported && <div className="flex flex-wrap items-center justify-end gap-3 text-[11px]">{resetConfirm ? <><span className="text-[var(--muted)]">Hapus tiga titik pH? TDS tetap tersimpan.</span><button type="button" disabled={busy} onClick={() => setResetConfirm(false)} className="min-h-9 px-2">Batal</button><button type="button" disabled={unavailable} onClick={() => run("cal-phreset")} className="min-h-9 rounded-md bg-[var(--action-bg)] px-3 font-medium text-[var(--on-action)] disabled:opacity-40">Hapus titik pH</button></> : <button type="button" disabled={busy} onClick={() => setResetConfirm(true)} className="min-h-9 font-medium text-[var(--accent)] disabled:opacity-40">Ulang kalibrasi pH</button>}</div>}
            {requested && <p role="status" className="text-[11px] leading-relaxed text-[var(--muted)]">{controlMessage || "Menunggu konfirmasi ESP32…"}</p>}
          </section>
          <section hidden={view !== "saved"} aria-label="Titik kalibrasi tersimpan">
            <h3 className="text-xs font-semibold sm:text-sm">{isPh ? "Titik pH tersimpan" : "Kalibrasi TDS tersimpan"}</h3>
            {isPh ? <dl className="mt-3 divide-y divide-[var(--line)]">{points.map((point, index) => <div key={point} className="flex items-center justify-between gap-3 py-3 text-xs"><dt>pH {point}</dt><dd className="flex items-center gap-1.5 tabular-nums text-[var(--muted)]">{saved?.[index] != null && <Check aria-hidden="true" className="h-3.5 w-3.5 text-[var(--accent)]" />}{!calibration ? "Belum diterima" : saved?.[index] == null ? "Belum disimpan" : `${saved[index]!.toFixed(4)} V`}</dd></div>)}</dl> : tdsMode === "one" ? <>
              <p className="mt-1 text-[11px] text-[var(--muted)]">Mode 1 titik · acuan air keran</p>
              <dl className="mt-3 divide-y divide-[var(--line)]">
                <div className="flex items-center justify-between gap-3 py-3 text-xs"><dt>Air keran</dt><dd className="flex items-center gap-1.5 font-medium tabular-nums text-[var(--muted)]">{calibration?.tdsReferencePpm != null && <Check aria-hidden="true" className="h-3.5 w-3.5 text-[var(--accent)]" />}{calibration?.tdsReferencePpm != null ? `${calibration.tdsReferencePpm.toLocaleString("id-ID")} ppm` : "Belum disimpan"}</dd></div>
                <div className="flex items-center justify-between gap-3 py-3 text-xs"><dt>Tegangan acuan</dt><dd className="tabular-nums text-[var(--muted)]">{calibration?.tdsReferenceVoltage != null ? `${calibration.tdsReferenceVoltage.toFixed(4)} V` : "—"}</dd></div>
              </dl>
            </> : <>
              <p className="mt-1 text-[11px] text-[var(--muted)]">Mode 3 titik · standar dan air keran</p>
              <dl className="mt-3 divide-y divide-[var(--line)]">
                {["500", "1.000"].map((point, index) => <div key={point} className="flex items-center justify-between gap-3 py-3 text-xs"><dt>TDS {point} ppm</dt><dd className="flex items-center gap-1.5 tabular-nums text-[var(--muted)]">{calibration && saved?.[index] != null && <Check aria-hidden="true" className="h-3.5 w-3.5 text-[var(--accent)]" />}{!calibration ? "Belum diterima" : saved?.[index] == null ? "Belum disimpan" : `${saved[index]!.toFixed(4)} V`}</dd></div>)}
                <div className="flex items-center justify-between gap-3 py-3 text-xs"><dt>Air keran · {calibration?.tdsReferencePpm ?? "—"} ppm</dt><dd className="flex items-center gap-1.5 tabular-nums text-[var(--muted)]">{calibration?.tdsReferenceVoltage != null && <Check aria-hidden="true" className="h-3.5 w-3.5 text-[var(--accent)]" />}{calibration?.tdsReferenceVoltage != null ? `${calibration.tdsReferenceVoltage.toFixed(4)} V` : "Belum disimpan"}</dd></div>
              </dl>
            </>}
          </section>
        </>}
        <section hidden={calibratable && view !== "info"} aria-label="Informasi komponen" className="space-y-4 text-[11px] leading-relaxed sm:text-xs"><p className="text-[var(--muted)]">{info.purpose}</p><div><h3 className="font-semibold">Pemasangan</h3><ul className="mt-2 divide-y divide-[var(--line)] text-[var(--muted)]">{info.wiring.map(line => <li key={line} className="py-2">{line}</li>)}</ul></div><details><summary className="flex min-h-11 list-none items-center justify-between font-medium">Perawatan & catatan<ChevronDown aria-hidden="true" className="h-3.5 w-3.5" /></summary><div className="space-y-2 text-[var(--muted)]">{info.notes.map(note => <p key={note}>{note}</p>)}</div></details></section>
      </div>
      {calibratable && view === "calibration" && !(device.key === "tds" && tdsMode === "one") && <footer className="flex shrink-0 items-center justify-between gap-3 border-t border-[var(--line)] px-4 py-3 pb-[max(0.75rem,env(safe-area-inset-bottom))]">
        {active && <button type="button" disabled={unavailable} onClick={() => run("cal-end")} className="min-h-9 text-[11px] font-medium text-[var(--accent)] disabled:opacity-40">Selesai kalibrasi</button>}
        {(!isLevel || !active) && <button type="button" disabled={unavailable || (!isLevel && (onePointUnsupported || signalInvalid || (active && (!captureReady || !confirmed || referenceInvalid))))} onClick={() => run(isLevel || !active ? "cal-start" : isPh ? commands[selected] : tdsMode === "one" ? "cal-tds-one" : selected === 2 ? "cal-tdsref" : commands[selected])} className="ml-auto flex min-h-9 w-fit items-center justify-center gap-1.5 rounded-md bg-[var(--action-bg)] px-3 text-[11px] font-semibold text-[var(--on-action)] disabled:bg-[var(--surface-soft)] disabled:text-[var(--muted)]">{busy && pendingOutput?.startsWith("cal-") && <LoaderCircle aria-hidden="true" className="h-3.5 w-3.5 animate-spin motion-reduce:animate-none" />}{isLevel ? "Mulai kalibrasi" : active ? !isPh && tdsMode === "one" ? "Simpan 1 titik air keran" : !isPh && selected === 2 ? `Simpan titik air keran ${Number(referencePpm).toLocaleString("id-ID")} ppm` : `Simpan titik ${points[selected]}${isPh ? "" : " ppm"}` : "Mulai kalibrasi"}</button>}
      </footer>}
    </div>
  </dialog>;
}
