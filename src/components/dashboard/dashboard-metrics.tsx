import { Activity, ArrowUpRight, Droplets, Thermometer, Waves } from "lucide-react";
import type { Reading } from "./use-telemetry";
import { sensorDestination, type SmartNavigate } from "./smart-navigation";
import { RollingValue } from "./rolling-value";

const sensors = [
  { key: "ph", label: "pH Air", unit: undefined, digits: 2, min: 5.5, max: 6.5, target: "Target 5,5–6,5", icon: Droplets },
  { key: "tds", label: "TDS Nutrisi", unit: "ppm", digits: 0, min: 750, max: 900, target: "Target 750–900", icon: Activity },
  { key: "temperature", label: "Suhu Air", unit: "°C", digits: 1, min: 20, max: 30, target: "Acuan 20–30 °C", icon: Thermometer },
] as const;
const cardClass = "group flex min-w-0 flex-col rounded-2xl border border-[var(--line)] bg-[var(--surface)] p-3 min-[720px]:p-4 text-left transition-colors hover:border-[#2D5A3C]/50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent)]";

export function DashboardMetrics({ reading, onNavigate }: { reading: Reading | null; onNavigate: SmartNavigate }) {
  return <section className="mb-2 grid grid-cols-2 gap-2 min-[720px]:mb-3 min-[720px]:gap-2.5 min-[720px]:grid-cols-4" aria-label="Data sensor utama">
    {sensors.map(({ key, label, unit, digits, min, max, target, icon: Icon }) => {
      const value = reading?.[key];
      const status = value === undefined ? key === "ph" && reading ? "Belum kalibrasi" : "—" : key === "tds" && reading?.tdsCalibrated === false ? "Sementara" : value < min ? "Rendah" : value > max ? "Tinggi" : "Normal";
      return <button key={key} type="button" className={cardClass} onClick={() => onNavigate({ tab: "data", target: `data-${key}`, message: `Ini riwayat ${label}. Buka kontrol di bawah grafik jika perlu penyesuaian.` })}>
        <div className="flex w-full items-center justify-between gap-2"><span className="text-[11px] min-[720px]:text-xs font-medium text-[var(--muted)]">{label}</span><Icon aria-hidden="true" className="h-4 w-4 shrink-0 text-[var(--accent)]" /></div>
        <RollingValue value={value} digits={digits} unit={unit} />
        <div className="mt-2 min-[720px]:mt-4 flex w-full flex-wrap items-center justify-between gap-1 border-t border-[var(--line)] pt-2 min-[720px]:pt-2.5"><span className="text-[9px] min-[720px]:text-[10px] text-[var(--muted)]">{target}</span><span className={`text-[9px] min-[720px]:text-[10px] font-medium ${status === "Normal" ? "text-[var(--accent)]" : "text-[var(--muted)]"}`}>{status}</span></div>
      </button>;
    })}
    <button type="button" className={cardClass} onClick={() => onNavigate(sensorDestination("water"))}>
      <div className="flex w-full items-center justify-between gap-2"><span className="text-[11px] min-[720px]:text-xs font-medium text-[var(--muted)]">Level Air</span><Waves aria-hidden="true" className="h-4 w-4 text-[var(--accent)]" /></div>
      <strong key={String(reading?.waterFull)} className="mt-2 min-[720px]:mt-4 flex min-h-9 min-[720px]:min-h-10 items-center text-xl min-[720px]:text-[25px] leading-tight font-semibold tracking-tight text-[var(--ink)] animate-[note-enter_200ms_ease-out] motion-reduce:animate-none">{reading?.waterFull === undefined ? "—" : reading.waterFull ? "Penuh" : "Perlu diisi"}</strong>
      <span className="mt-1 flex h-4 items-center gap-1.5 text-[9px] min-[720px]:text-[10px] text-[var(--muted)]"><span className={`h-1.5 w-1.5 rounded-full ${reading?.waterFull === undefined ? "bg-neutral-300" : reading.waterFull ? "bg-[#2D5A3C]" : "bg-amber-500"}`} />{reading?.waterFull === undefined ? "Menunggu pelampung" : "Pelampung"}</span>
      <div className="mt-2 min-[720px]:mt-4 flex w-full items-center justify-between border-t border-[var(--line)] pt-2 min-[720px]:pt-2.5 text-[9px] min-[720px]:text-[10px] text-[var(--accent)]"><span>Kontrol air</span><ArrowUpRight aria-hidden="true" className="h-3 w-3" /></div>
    </button>
  </section>;
}
