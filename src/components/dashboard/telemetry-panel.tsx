"use client";
import { Bar, BarChart, ResponsiveContainer, ReferenceArea, XAxis, YAxis, Tooltip } from "recharts";
import { useEffect, useRef, useState } from "react";
import { sensorDestination, type SmartNavigate } from "./smart-navigation";
import type { Reading } from "./use-telemetry";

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
  return <>{display?.toFixed(digits) ?? "—"}</>;
}

const sensors = [
  { key: "ph", label: "pH Air", description: "Tingkat keasaman air tandon", unit: "pH", min: 5.5, max: 6.5, digits: 2, domain: [0, 14] },
  { key: "tds", label: "TDS Nutrisi", description: "Kepekatan zat terlarut dalam air", unit: "ppm", min: 750, max: 900, digits: 0, domain: [0, 1200] },
  { key: "temperature", label: "Suhu Air", description: "Temperatur air di dalam tandon", unit: "°C", min: 20, max: 30, digits: 1, domain: [0, 40] },
] as const;

export function TelemetryPanel({ reading, history, connected, simulated, onNavigate }: { onNavigate: SmartNavigate; simulated: boolean; reading: Reading | null; history: Reading[]; connected: boolean }) {
  const chart = history.map(point => ({ ...point, time: new Date(point.timestamp).toLocaleTimeString("id-ID", { timeZone: "Asia/Jakarta", hour: "2-digit", minute: "2-digit", second: "2-digit" }) }));
  return <section className="space-y-2 min-[720px]:space-y-3" aria-label="Telemetri sensor">

    <div className="grid grid-cols-1 gap-2 min-[720px]:gap-2.5 lg:grid-cols-3">{sensors.map(sensor => {
      const value = reading?.[sensor.key];
      const normal = value !== undefined && value >= sensor.min && value <= sensor.max;
      return <article key={sensor.key} id={`data-${sensor.key}`} tabIndex={-1} className="scroll-mt-20 focus:outline-2 focus:outline-[#2D5A3C] min-w-0 rounded-2xl border border-neutral-200 bg-white p-3">
        <div className="flex flex-wrap items-center justify-between gap-2"><div><h2 className="text-xs min-[720px]:text-base font-semibold text-neutral-900">{sensor.label}</h2><p className="mt-0.5 text-[11px] min-[720px]:text-[11px] min-[720px]:text-xs text-neutral-500">{sensor.description}</p></div><span className={`rounded-full px-2 py-1 text-[10px] ${value === undefined ? "bg-neutral-100 text-neutral-500" : normal ? "bg-[#EDF5EF] text-[#2D5A3C]" : "bg-amber-50 text-amber-800"}`}>{value === undefined ? "Belum ada data" : normal ? "Dalam rentang" : "Di luar rentang"}</span></div>
        <p className="mt-3 min-[720px]:mt-5 flex items-baseline gap-2"><strong className="text-2xl min-[720px]:text-3xl font-semibold tracking-tight text-[#2D5A3C] tabular-nums transition-all duration-500 motion-reduce:transition-none"><AnimatedValue value={value} digits={sensor.digits} /></strong><span className="text-[11px] min-[720px]:text-xs text-neutral-500">{sensor.unit}</span></p>
        <p className="mt-2 text-[11px] min-[720px]:text-xs text-neutral-500">Rentang acuan {sensor.min}–{sensor.max} {sensor.unit}</p>
        <div className="mt-3 h-28 min-[720px]:mt-4 min-[720px]:h-32" aria-label={`Riwayat ${sensor.label}`}>
          {chart.length ? <ResponsiveContainer width="100%" height="100%"><BarChart data={chart} margin={{ left: -28, right: 4 }}><XAxis dataKey="time" minTickGap={55} tick={{ fontSize: 9, fill: "#737373" }} axisLine={false} tickLine={false} /><YAxis domain={[...sensor.domain]} tick={{ fontSize: 9, fill: "#737373" }} axisLine={false} tickLine={false} /><ReferenceArea y1={sensor.min} y2={sensor.max} fill="#2D5A3C" fillOpacity={0.07} /><Tooltip contentStyle={{ borderRadius: 12, border: "1px solid #e5e5e5", fontSize: 12 }} /><Bar name={sensor.label} unit={` ${sensor.unit}`} dataKey={sensor.key} fill="#2D5A3C" radius={[3, 3, 0, 0]} maxBarSize={18} animationDuration={500} /></BarChart></ResponsiveContainer> : <div className="flex h-full items-center justify-center rounded-xl border border-dashed border-neutral-200 text-xs text-neutral-400">Riwayat muncul saat data diterima</div>}
        </div>
        <button type="button" onClick={() => onNavigate(sensorDestination(sensor.key, value))} className="mt-2 min-h-11 flex w-full items-center justify-between border-t border-neutral-100 pt-3 text-left text-[11px] min-[720px]:text-xs font-medium text-[#2D5A3C]">{sensor.key === "temperature" ? "Periksa sensor suhu" : "Lihat kontrol terkait"}<span aria-hidden="true">→</span></button>
      </article>;
    })}</div>
    <button type="button" onClick={() => onNavigate(sensorDestination("water"))} className="flex w-full items-center justify-between rounded-2xl border border-neutral-200 bg-white p-3 min-[720px]:p-4 text-left transition-colors hover:border-[#2D5A3C]"><span className="text-xs min-[720px]:text-sm text-neutral-700">Level air<span className="mt-1 block text-xs text-[#2D5A3C]">Menuju kontrol Isi Air →</span></span><strong className="text-xs min-[720px]:text-sm text-[#2D5A3C]">{reading ? reading.waterFull ? "Penuh" : "Perlu diisi" : "—"}</strong></button>
    <p id="telemetry-status" tabIndex={-1} role="status" className="scroll-mt-20 text-xs leading-relaxed text-neutral-500 focus:outline-2 focus:outline-[#2D5A3C]">{simulated ? "Simulasi · data dummy · pembaruan 2 detik. " : connected ? "ESP32 terhubung. " : "Menunggu koneksi ESP32. "}{reading ? `Data terakhir: ${new Date(reading.timestamp).toLocaleString("id-ID", { timeZone: "Asia/Jakarta" })} WIB.` : "Data sensor asli akan tampil setelah sumber ESP32 terhubung."} Rentang acuan perlu disesuaikan dengan tanaman dan kalibrasi.</p>
  </section>;
}
