import { Activity, ArrowUpRight, Droplets, Thermometer, Waves } from "lucide-react";
import type { Reading } from "./use-telemetry";
import { sensorDestination, type SmartNavigate } from "./smart-navigation";
import { RollingValue } from "./rolling-value";
import { LEGACY_TARGETS, sensorBounds, type PlantProfile } from "@/lib/plant-settings";

const sensors = [
  { key: "ph", label: "pH Air", unit: undefined, digits: 2, min: 5.5, max: 6.5, target: "Target 5,5–6,5", icon: Droplets },
  { key: "tds", label: "TDS Nutrisi", unit: "ppm", digits: 0, min: 750, max: 900, target: "Target 750–900", icon: Activity },
  { key: "temperature", label: "Suhu Air", unit: "°C", digits: 1, min: 20, max: 30, target: "Acuan 20–30 °C", icon: Thermometer },
] as const;
const cardClass = "group grid w-full min-w-0 grid-cols-[minmax(0,1fr)_auto] items-center gap-x-4 px-4 py-3 text-left transition-colors hover:bg-[var(--surface-soft)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent)] min-[720px]:flex min-[720px]:flex-col min-[720px]:items-stretch min-[720px]:p-5";

export function DashboardMetrics({ reading, connected, onNavigate, profile = LEGACY_TARGETS }: { reading: Reading | null; connected: boolean; onNavigate: SmartNavigate; profile?: PlantProfile }) {
  return <section className="mb-3 divide-y divide-[var(--line)] overflow-hidden rounded-md border border-[var(--line)] bg-[var(--surface)] min-[720px]:mb-5 min-[720px]:grid min-[720px]:grid-cols-4 min-[720px]:divide-x min-[720px]:divide-y-0" aria-label="Data sensor utama">
    {sensors.map(({ key, label, unit, digits, icon: Icon }) => {
      const { min, max } = sensorBounds(profile, key);
      const target = `${key === "temperature" ? "Acuan" : "Target"} ${min.toLocaleString("id-ID")}–${max.toLocaleString("id-ID")}${key === "temperature" ? " °C" : ""}`;
      const value = reading?.[key];
      const status = value === undefined ? !connected ? "Offline" : key === "tds" && reading?.calibration?.tdsSignalValid === false ? "Periksa sensor" : key === "ph" && reading ? "Belum kalibrasi" : "Menunggu" : key === "tds" && reading?.tdsCalibrated === false ? "Sementara" : value < min ? "Rendah" : value > max ? "Tinggi" : "Normal";
      return <button key={key} type="button" className={cardClass} onClick={() => onNavigate({ tab: "data", target: `data-${key}`, message: `Ini riwayat ${label}. Buka kontrol di bawah grafik jika perlu penyesuaian.` })}>
        <div className="flex items-center gap-2 min-[720px]:w-full min-[720px]:justify-between"><Icon aria-hidden="true" className="h-4 w-4 shrink-0 text-[var(--accent)] min-[720px]:order-2" /><span className="text-xs font-medium text-[var(--ink)] min-[720px]:text-[var(--muted)]">{label}</span></div>
        <div className="col-start-2 row-span-2 row-start-1 max-[719px]:[&>div]:mt-0 max-[719px]:[&>div]:justify-end max-[719px]:[&>span]:justify-end min-[720px]:contents"><RollingValue value={value} digits={digits} unit={unit} emptyMessage={!connected ? "ESP32 offline" : key === "tds" && reading?.calibration?.tdsSignalValid === false ? "Periksa sinyal A1" : "Menunggu data"} /></div>
        <div className="mt-1.5 flex flex-wrap items-center gap-1.5 min-[720px]:mt-4 min-[720px]:w-full min-[720px]:justify-between min-[720px]:border-t min-[720px]:border-[var(--line)] min-[720px]:pt-2.5"><span className="text-[10px] min-[720px]:text-[11px] text-[var(--muted)]">{target}</span><span className={`text-[10px] font-medium min-[720px]:rounded-md min-[720px]:px-1.5 min-[720px]:py-0.5 ${status === "Normal" ? "text-[var(--accent)] min-[720px]:bg-[var(--positive-bg)]" : status === "Menunggu" ? "text-[var(--muted)] min-[720px]:bg-[var(--surface-soft)]" : "text-[var(--warning-ink)] min-[720px]:bg-[var(--warning-bg)]"}`}>{status}</span></div>
      </button>;
    })}
    <button type="button" className={cardClass} onClick={() => onNavigate(sensorDestination("water"))}>
      <div className="flex items-center gap-2 min-[720px]:w-full min-[720px]:justify-between"><Waves aria-hidden="true" className="h-4 w-4 text-[var(--accent)] min-[720px]:order-2" /><span className="text-xs font-medium text-[var(--ink)] min-[720px]:text-[var(--muted)]">Level Air</span></div>
      <strong key={String(reading?.waterFull)} className="col-start-2 row-start-1 text-right text-sm font-semibold leading-tight tracking-tight text-[var(--ink)] animate-[note-enter_200ms_ease-out] motion-reduce:animate-none min-[720px]:mt-4 min-[720px]:flex min-[720px]:min-h-10 min-[720px]:items-center min-[720px]:text-left min-[720px]:text-[25px]">{reading?.waterFull === undefined ? "—" : reading.waterFull ? "Penuh" : "Perlu diisi"}</strong>
      <span className="col-start-2 row-start-2 mt-1 flex h-4 items-center justify-end gap-1.5 text-[10px] text-[var(--muted)] min-[720px]:justify-start"><span className={`h-1.5 w-1.5 rounded-md ${reading?.waterFull === undefined ? "bg-neutral-300" : reading.waterFull ? "bg-[var(--accent)]" : "bg-amber-500"}`} />{reading?.waterFull === undefined ? "Menunggu pelampung" : "Pelampung"}</span>
      <div className="col-start-1 row-start-2 mt-1.5 flex items-center gap-1 text-[10px] text-[var(--accent)] min-[720px]:mt-4 min-[720px]:w-full min-[720px]:justify-between min-[720px]:border-t min-[720px]:border-[var(--line)] min-[720px]:pt-2.5"><span>Kontrol air</span><ArrowUpRight aria-hidden="true" className="h-3 w-3" /></div>
    </button>
  </section>;
}
