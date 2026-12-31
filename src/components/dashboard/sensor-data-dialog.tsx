"use client";
import { useEffect, useRef, useState } from "react";
import { Download, X } from "lucide-react";
import { Line, LineChart, ResponsiveContainer, ReferenceArea, XAxis, YAxis, Tooltip } from "recharts";
import type { Reading } from "./telemetry-reading";
import { analyzeSensor, measurement, minuteCoverage, researchCsv, type SensorKey } from "./sensor-analysis";
import { sensorBounds, type PlantProfile } from "@/lib/plant-settings";

const labels = { ph: "pH Air", tds: "TDS Nutrisi", temperature: "Suhu Air" };
const units = { ph: "pH", tds: "ppm", temperature: "°C" };
const digits = { ph: 2, tds: 0, temperature: 1 };
const formatTime = (timestamp: string) => new Date(timestamp).toLocaleString("id-ID", { timeZone: "Asia/Jakarta", day: "2-digit", month: "short", hour: "2-digit", minute: "2-digit", second: "2-digit" });
const format = (v: number | null | undefined, d: number) => v == null ? "—" : v.toLocaleString("id-ID", { minimumFractionDigits: d, maximumFractionDigits: d });
const calibrationLabel = (v: boolean | undefined) => v === undefined ? "Tidak tersedia" : v ? "Terkalibrasi" : "Belum kalibrasi";

export function SensorDataDialog({ sensor, history, reading, profile, connected, simulated, onClose }: { sensor: SensorKey; history: Reading[]; reading: Reading | null; profile: PlantProfile; connected: boolean; simulated: boolean; onClose: () => void }) {
  const ref = useRef<HTMLDialogElement>(null);
  const [hours, setHours] = useState(0);
  const [page, setPage] = useState(0);
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const timer = window.setInterval(() => setNow(Date.now()), 30000);
    return () => window.clearInterval(timer);
  }, []);
  useEffect(() => {
    const dialog = ref.current;
    const trigger = document.activeElement as HTMLElement | null;
    const overflow = document.body.style.overflow;
    dialog?.showModal(); document.body.style.overflow = "hidden";
    return () => { dialog?.close(); document.body.style.overflow = overflow; trigger?.focus({ preventScroll: true }); };
  }, []);
  const dayStart = Math.floor((now + 7 * 3600000) / 86400000) * 86400000 - 7 * 3600000;
  const points = history.filter(p => {
    const time = Date.parse(p.timestamp);
    return Number.isFinite(time) && time >= Math.max(dayStart, hours ? now - hours * 3600000 : dayStart) && time < dayStart + 86400000;
  }).toSorted((a, b) => Date.parse(a.timestamp) - Date.parse(b.timestamp));
  const bounds = sensorBounds(profile, sensor);
  const stats = analyzeSensor(points, sensor, bounds.min, bounds.max);
  const coverage = minuteCoverage(points);
  const pages = Math.max(1, Math.ceil(points.length / 25));
  const currentPage = Math.min(page, pages - 1);
  const rows = points.toReversed().slice(currentPage * 25, (currentPage + 1) * 25);
  const chart = points.flatMap((p, index) => {
    const time = Date.parse(p.timestamp);
    const previous = index ? Date.parse(points[index - 1].timestamp) : time;
    const gap = Math.floor(time / 60000) - Math.floor(previous / 60000) > 1;
    return [...(gap ? [{ time: previous + 60000, value: null }] : []), { time, value: measurement(p, sensor) }];
  });
  const voltage = sensor === "ph" ? reading?.calibration?.phVoltage : sensor === "tds" ? reading?.calibration?.tdsVoltage : undefined;
  function download() {
    const url = URL.createObjectURL(new Blob([researchCsv(points, { profile: profile.name, sensor: labels[sensor], ...bounds, unit: units[sensor], simulated })], { type: "text/csv;charset=utf-8" }));
    const a = document.createElement("a"); a.href = url; a.download = `difarm-${sensor}-${new Date(now + 7 * 3600000).toISOString().slice(0, 10)}.csv`; a.click(); setTimeout(() => URL.revokeObjectURL(url), 1000);
  }
  return <dialog ref={ref} aria-labelledby="sensor-detail-title" onCancel={onClose} onClick={e => { if (e.target === e.currentTarget) onClose(); }} className="fixed inset-0 m-auto max-h-[calc(100dvh-1.5rem)] w-[calc(100%-1.5rem)] max-w-4xl overflow-hidden rounded-md border border-[var(--line)] bg-[var(--surface)] p-0 text-[var(--ink)] backdrop:bg-black/45">
    <div className="flex max-h-[calc(100dvh-1.5rem)] flex-col">
      <header className="flex shrink-0 items-center justify-between gap-3 border-b border-[var(--line)] px-4 py-2"><div><h2 id="sensor-detail-title" className="text-sm font-semibold">Detail data · {labels[sensor]}</h2><p className="mt-1 text-xs text-[var(--muted)]">ESP32-01 · {simulated ? "Simulasi" : connected ? "Online" : "Offline"} · Waktu WIB</p></div><button autoFocus onClick={onClose} aria-label="Tutup detail data" className="flex h-11 w-11 shrink-0 items-center justify-center rounded-md hover:bg-[var(--surface-soft)]"><X size={18} /></button></header>
      <div className="space-y-5 overflow-y-auto p-4 text-xs sm:p-5">
        <section aria-label="Pengukuran terakhir" className="rounded-md bg-[var(--surface-soft)] p-4"><p className="text-[var(--muted)]">Pembacaan terakhir perangkat</p><p className="mt-1 text-3xl font-semibold text-[var(--accent)]">{format(reading ? measurement(reading, sensor) : null, digits[sensor])} <span className="text-sm font-normal">{units[sensor]}</span></p><p className="mt-2 text-[var(--muted)]">{reading ? `${formatTime(reading.timestamp)} WIB` : "Belum ada pembacaan"}</p><p className="mt-2">Acuan profil {profile.name} · {bounds.min}–{bounds.max} {units[sensor]}</p>{sensor === "temperature" && <p className="mt-1 text-[var(--muted)]">Rentang suhu menjadi peringatan; tidak menghambat koreksi pH atau nutrisi.</p>}</section>
        <div className="flex flex-wrap items-center justify-between gap-3"><h3 className="font-semibold">Riwayat & statistik</h3><label className="flex items-center gap-2">Periode<select aria-label="Periode" value={hours} onChange={e => { setHours(Number(e.target.value)); setPage(0); }} className="rounded-md border border-[var(--line)] bg-[var(--surface)] p-2"><option value={0}>Hari ini (WIB)</option><option value={6}>6 jam terakhir hari ini</option><option value={1}>1 jam terakhir hari ini</option></select></label></div>
        <p className="leading-relaxed text-[var(--muted)]">Sampel pertama per menit dari riwayat yang tersedia hari ini, bukan seluruh pembacaan mentah. Acuan memakai profil saat ini. Persentase dihitung dari jumlah sampel yang dapat dianalisis, bukan durasi waktu.</p>
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">{[["Sampel dianalisis", stats.count], ["Kosong / belum kalibrasi", stats.missing], ["Minimum", format(stats.min, digits[sensor])], ["Maksimum", format(stats.max, digits[sensor])], ["Rata-rata", format(stats.mean, Math.max(2, digits[sensor]))], ["Median", format(stats.median, Math.max(2, digits[sensor]))], ["Simpangan baku sampel", format(stats.sd, 2)], ["Dalam rentang", stats.count ? `${format(stats.within / stats.count * 100, 1)}% (${stats.within})` : "—"]].map(([label, value]) => <div key={label} className="rounded-md border border-[var(--line)] p-3"><p className="text-[var(--muted)]">{label}</p><p className="mt-2 text-base font-semibold tabular-nums">{value}</p></div>)}</div>
        <p className="text-[var(--muted)]">Di bawah acuan {stats.below} sampel · Di atas acuan {stats.above} sampel. Nilai statistik menggunakan {units[sensor]}; simpangan baku tersedia jika ada minimal 2 sampel.</p>
        {points.length > 0 ? <><p className="text-[var(--muted)]">{formatTime(points[0].timestamp)} – {formatTime(points.at(-1)!.timestamp)} WIB · {coverage.recorded} menit memiliki rekaman · {coverage.absent} menit tanpa rekaman di antara sampel pertama dan terakhir.</p><div className="h-56 w-full" aria-label={`Grafik riwayat lengkap ${labels[sensor]}`}><ResponsiveContainer width="100%" height="100%"><LineChart data={chart} margin={{ left: -20, right: 12, top: 8 }}><XAxis dataKey="time" type="number" domain={["dataMin", "dataMax"]} tickFormatter={v => new Date(v).toLocaleTimeString("id-ID", { timeZone: "Asia/Jakarta", hour: "2-digit", minute: "2-digit" })} minTickGap={45} tick={{ fontSize: 10 }} /><YAxis domain={["auto", "auto"]} tick={{ fontSize: 10 }} /><ReferenceArea y1={bounds.min} y2={bounds.max} fill="var(--accent)" fillOpacity={0.08} ifOverflow="extendDomain" /><Tooltip labelFormatter={v => `${formatTime(new Date(Number(v)).toISOString())} WIB`} formatter={v => [typeof v === "number" ? `${format(v, digits[sensor])} ${units[sensor]}` : "—", labels[sensor]]} contentStyle={{ background: "var(--surface)", borderColor: "var(--line)", borderRadius: 6 }} /><Line dataKey="value" stroke="var(--accent)" strokeWidth={2} dot={{ r: 2, fill: "var(--accent)", strokeWidth: 0 }} connectNulls={false} isAnimationActive={false} /></LineChart></ResponsiveContainer></div></> : <p className="rounded-md bg-[var(--surface-soft)] p-4 text-[var(--muted)]">Belum ada riwayat pada periode ini. Pembacaan terakhir di atas terpisah dari statistik riwayat.</p>}
        <section className="space-y-2"><h3 className="font-semibold">Konteks kalibrasi terakhir</h3><p>{sensor === "ph" ? calibrationLabel(reading?.phCalibrated) : sensor === "tds" ? calibrationLabel(reading?.tdsCalibrated) : "Status kalibrasi suhu tidak tersedia dari perangkat."}{sensor !== "temperature" && ` · Tegangan terakhir ${format(voltage, 4)} V`}</p><p className="leading-relaxed text-[var(--muted)]">Status ini mengikuti pembacaan terakhir perangkat. Tegangan dan waktu kalibrasi historis tidak tersedia dalam arsip ini. Jumlah desimal pada tampilan tidak menyatakan akurasi sensor. Data tetap perlu diverifikasi dengan alat pembanding untuk riset.</p></section>
        <section className="space-y-3"><h3 className="font-semibold">Tabel pengukuran · terbaru lebih dahulu</h3><div className="overflow-x-auto rounded-md border border-[var(--line)]"><table className="w-full whitespace-nowrap text-left text-[11px]"><thead className="bg-[var(--surface-soft)]"><tr>{["Waktu WIB", "pH", "TDS (ppm)", "Suhu (°C)", "Kalibrasi pH / TDS"].map(v => <th key={v} className="px-3 py-3 font-medium">{v}</th>)}</tr></thead><tbody>{rows.map(p => <tr key={p.timestamp} className="border-t border-[var(--line)]"><td className="px-3 py-3">{formatTime(p.timestamp)}</td>{(["ph", "tds", "temperature"] as const).map(key => <td key={key} className="px-3 py-3 tabular-nums">{format(measurement(p, key), digits[key])}</td>)}<td className="px-3 py-3">{calibrationLabel(p.phCalibrated)} / {calibrationLabel(p.tdsCalibrated)}</td></tr>)}{!rows.length && <tr><td colSpan={5} className="p-4 text-[var(--muted)]">Belum ada data.</td></tr>}</tbody></table></div><div className="flex items-center justify-between gap-2"><button disabled={currentPage === 0} onClick={() => setPage(currentPage - 1)} className="min-h-11 px-2 text-[var(--accent)] disabled:opacity-35">Sebelumnya</button><span>{currentPage + 1} / {pages} · {points.length} rekaman</span><button disabled={currentPage >= pages - 1} onClick={() => setPage(currentPage + 1)} className="min-h-11 px-2 text-[var(--accent)] disabled:opacity-35">Berikutnya</button></div></section>
      </div>
      <footer className="flex shrink-0 items-center justify-between gap-3 border-t border-[var(--line)] px-4 py-2"><span className="text-[11px] text-[var(--muted)]">CSV mengikuti periode terpilih · 3 sensor</span><button disabled={!points.length} onClick={download} className="flex min-h-11 items-center gap-2 rounded-md bg-[var(--accent)] px-3 text-xs font-medium text-white disabled:opacity-40"><Download size={15} />Unduh CSV</button></footer>
    </div>
  </dialog>;
}
