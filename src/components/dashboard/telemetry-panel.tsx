"use client";
import { Bar, BarChart, ResponsiveContainer, ReferenceArea, XAxis, YAxis, Tooltip } from "recharts";
import { useEffect, useMemo, useRef, useState } from "react";
import { SensorDataDialog } from "./sensor-data-dialog";
import { useHistoryPeriod } from "./history-period";
import { DAY } from "./telemetry-history";
import { measurement, type SensorKey } from "./sensor-analysis";
import type { Reading } from "./use-telemetry";
import { LEGACY_TARGETS, sensorBounds, type PlantProfile } from "@/lib/plant-settings";

function AnimatedValue({ value, digits }: { value: number | undefined; digits: number }) {
  const previous = useRef<number | undefined>(undefined);
  const [display, setDisplay] = useState<number | undefined>(undefined);
  useEffect(() => {
    if (value === undefined) return;
    const start = previous.current ?? value;
    const started = performance.now();
    const duration = window.matchMedia("(prefers-reduced-motion: reduce)").matches ? 0 : 450;
    let frame: number;
    function update(now: number) {
      const progress = duration === 0 ? 1 : Math.min(1, (now - started) / duration);
      const next = start + (value! - start) * progress;
      previous.current = next;
      setDisplay(next);
      if (progress < 1) frame = requestAnimationFrame(update);
    }
    frame = requestAnimationFrame(update);
    return () => cancelAnimationFrame(frame);
  }, [value]);
  return <>{value === undefined ? "—" : display?.toFixed(digits) ?? "—"}</>;
}

const sensors = [
  { key: "ph", label: "pH Air", description: "Tingkat keasaman air tandon", unit: "pH", min: 5.5, max: 6.5, digits: 2, domain: [0, 14] },
  { key: "tds", label: "TDS Nutrisi", description: "Kepekatan zat terlarut dalam air", unit: "ppm", min: 750, max: 900, digits: 0, domain: [0, 1200] },
  { key: "temperature", label: "Suhu Air", description: "Temperatur air di dalam tandon", unit: "°C", min: 20, max: 30, digits: 1, domain: [0, 40] },
] as const;

export function TelemetryPanel({ reading, history, connected, simulated, profile = LEGACY_TARGETS }: { simulated: boolean; reading: Reading | null; history: Reading[]; connected: boolean; profile?: PlantProfile }) {
  const [detail, setDetail] = useState<SensorKey | null>(null);
  const period = useHistoryPeriod(history);
  const { start, end, points, multi, short } = period;
  const chart = useMemo(() => {
    const step = multi ? DAY : short ? 300000 : 3600000;
    const bins = Array.from({ length: Math.ceil((end - start) / step) }, () => [] as Reading[]);
    for (const p of points) bins[Math.floor((Date.parse(p.timestamp) - start) / step)]?.push(p);
    const formatter = new Intl.DateTimeFormat("id-ID", { timeZone: "Asia/Jakarta", ...(multi ?
      { day: "numeric", month: "short" } : { hour: "2-digit", minute: "2-digit" }) });
    return bins.map((bin, index) => {
      function mean(key: SensorKey) {
        const values = bin.map(p => measurement(p, key)).filter(v => v !== null);
        return values.length ? values.reduce((sum, v) => sum + v, 0) / values.length : undefined;
      }
      return { time: formatter.format(start + index * step), ph: mean("ph"), tds: mean("tds"), temperature: mean("temperature") };
    });
  }, [points, start, end, multi, short]);
  return <section className="space-y-2 min-[720px]:space-y-3" aria-label="Telemetri sensor">
    <div className="rounded-md border border-[var(--line)] bg-[var(--surface)] px-4 py-3">{period.filter}</div>

    <div className="divide-y divide-[var(--line)] overflow-hidden rounded-md border border-[var(--line)] bg-[var(--surface)] lg:grid lg:grid-cols-3 lg:divide-x lg:divide-y-0">{sensors.map(item => {
      const sensor = { ...item, ...sensorBounds(profile, item.key), domain: [0, Math.max(item.domain[1], sensorBounds(profile, item.key).max * 1.15)] };
      const value = reading?.[sensor.key];
      const normal = value !== undefined && value >= sensor.min && value <= sensor.max;
      const uncalibrated = sensor.key === "ph" ? reading?.phCalibrated === false : sensor.key === "tds" && reading?.tdsCalibrated === false;
      const hasSamples = chart.some(point => point[sensor.key] !== undefined);
      return <article key={sensor.key} id={`data-${sensor.key}`} tabIndex={-1} className="min-w-0 scroll-mt-20 px-4 py-4 focus:outline-2 focus:outline-[var(--accent)] min-[720px]:p-5">
        <div className="flex flex-wrap items-center justify-between gap-2"><div><h2 className="text-xs min-[720px]:text-base font-semibold text-[var(--ink)]">{sensor.label}</h2><p className="mt-0.5 text-[11px] min-[720px]:text-xs text-[var(--muted)]">Terkini · {sensor.description}</p></div><span className={`rounded-md px-2 py-1 text-[10px] ${value === undefined || uncalibrated ? "bg-[var(--surface-soft)] text-[var(--muted)]" : normal ? "bg-[var(--positive-bg)] text-[var(--accent)]" : "bg-[var(--warning-bg)] text-[var(--warning-ink)]"}`}>{uncalibrated ? "Belum kalibrasi" : value === undefined ? "Belum ada data" : normal ? "Dalam rentang" : "Di luar rentang"}</span></div>
        <p className="mt-3 min-[720px]:mt-5 flex items-baseline gap-2"><strong className="text-[22px] min-[720px]:text-3xl font-semibold tracking-tight text-[var(--accent)] tabular-nums transition-all duration-500 motion-reduce:transition-none"><AnimatedValue value={value} digits={sensor.digits} /></strong><span className="text-[11px] min-[720px]:text-xs text-[var(--muted)]">{sensor.unit}</span></p>
        <p className="mt-2 text-[11px] min-[720px]:text-xs text-[var(--muted)]">Rentang acuan {sensor.min}–{sensor.max} {sensor.unit}</p>
        <p className="mt-3 text-[11px] font-medium text-[var(--muted)]">Riwayat · Rata-rata per {multi ? "hari" : short ? "5 menit" : "jam"}</p>
        <div className={hasSamples ? "mt-3 h-28 min-[720px]:mt-4 min-[720px]:h-32" : "mt-3 py-2"} aria-label={`Riwayat ${sensor.label}`}>
          {hasSamples ? <ResponsiveContainer width="100%" height="100%"><BarChart data={chart} margin={{ left: -28, right: 4 }}><XAxis dataKey="time" minTickGap={55} tick={{ fontSize: 10, fill: "var(--muted)" }} axisLine={false} tickLine={false} /><YAxis domain={[...sensor.domain]} tick={{ fontSize: 10, fill: "var(--muted)" }} axisLine={false} tickLine={false} /><ReferenceArea y1={sensor.min} y2={sensor.max} fill="var(--accent)" fillOpacity={0.07} /><Tooltip formatter={(value) => typeof value === "number" ? value.toLocaleString("id-ID", { minimumFractionDigits: sensor.digits, maximumFractionDigits: sensor.digits }) : "—"} contentStyle={{ borderRadius: 6, border: "1px solid var(--line)", background: "var(--surface)", color: "var(--ink)", fontSize: 12 }} /><Bar name={sensor.label} unit={` ${sensor.unit}`} dataKey={sensor.key} fill="var(--accent)" radius={[6, 6, 0, 0]} maxBarSize={18} isAnimationActive={false} /></BarChart></ResponsiveContainer> : <p className="text-[11px] text-[var(--muted)]">{period.ready ? "Tidak ada pengukuran pada periode ini." : "—"}</p>}
        </div>
        <button type="button" aria-haspopup="dialog" aria-label={`Lihat detail data ${sensor.label}`} onClick={() => setDetail(sensor.key)} className="mt-2 min-h-11 flex w-full items-center justify-between border-t border-[var(--line)] pt-3 text-left text-[11px] min-[720px]:text-xs font-medium text-[var(--accent)]">Lihat detail data<span aria-hidden="true">→</span></button>
      </article>;
    })}</div>
    <p id="telemetry-status" tabIndex={-1} role="status" className="scroll-mt-20 text-xs leading-relaxed text-[var(--muted)] focus:outline-2 focus:outline-[var(--accent)]">{simulated ? "Simulasi · data dummy · pembaruan 2 detik. " : connected ? "ESP32 terhubung. " : "Menunggu koneksi ESP32. "}{reading ? `Data terakhir: ${new Date(reading.timestamp).toLocaleString("id-ID", { timeZone: "Asia/Jakarta" })} WIB.` : "Data sensor asli akan tampil setelah sumber ESP32 terhubung."} Rentang acuan perlu disesuaikan dengan tanaman dan kalibrasi.</p>
    {detail && <SensorDataDialog sensor={detail} period={period} reading={reading} profile={profile} connected={connected} simulated={simulated} onClose={() => setDetail(null)} />}
  </section>;
}
