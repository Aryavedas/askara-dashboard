"use client";

import { Activity, ArrowDownRight, ArrowUpRight, CheckCircle2, Info } from "lucide-react";
import { useMemo, useState } from "react";
import type { Reading } from "./use-telemetry";
import { tdsPeriods, tdsPeriodMean } from "./tds-periods";
import { LEGACY_TARGETS, type PlantProfile } from "@/lib/plant-settings";

const formatPpm = (value: number) => Math.round(value).toLocaleString("id-ID");

export function TdsChart({ readings, profile = LEGACY_TARGETS }: { readings: Reading[]; profile?: PlantProfile }) {
  const IDEAL_MIN = profile.tdsMin;
  const IDEAL_MAX = profile.tdsMax;
  const periods = useMemo(() => tdsPeriods(readings), [readings]);
  const history = periods.filter((point): point is typeof point & { tds: number } => point.tds !== undefined);
  const [selection, setSelected] = useState<string | null>(null);
  const selected = history.find(point => point.timestamp === selection) ?? history.at(-1);
  if (!selected) return <article className="flex min-h-44 flex-col justify-center rounded-md border border-[var(--line)] bg-[var(--surface)] p-5 min-[1100px]:rounded-none min-[1100px]:border-0 min-[1100px]:p-6"><Activity aria-hidden="true" className="mb-3 h-5 w-5 text-[var(--accent)]" /><h2 className="text-sm font-semibold text-[var(--ink)]">Riwayat nutrisi</h2><p className="mt-1.5 max-w-sm text-xs leading-relaxed text-[var(--muted)]">Grafik akan terisi setelah rekaman tersedia di database. Setiap batang merangkum pembacaan selama 4 jam.</p></article>;
  const MAX_SCALE = Math.ceil(Math.max(1000, IDEAL_MAX * 1.15, ...history.map(point => point.tds)) / 100) * 100;

  const values = history.map((h) => h.tds);
  const avgTds = Math.round(tdsPeriodMean(periods)!);
  const maxTds = Math.max(...values);
  const minTds = Math.min(...values);

  const selectedIndex = history.findIndex((h) => h.timestamp === selected.timestamp);
  const prevPoint = selectedIndex > 0 ? history[selectedIndex - 1] : null;
  const delta = prevPoint ? Math.round(selected.tds - prevPoint.tds) : 0;

  const isIdeal = selected.tds >= IDEAL_MIN && selected.tds <= IDEAL_MAX;

  return (
    <article className="min-w-0 overflow-hidden rounded-md border border-[var(--line)] bg-[var(--surface)] min-[1100px]:rounded-none min-[1100px]:border-0">
      {/* 1. Header & Ringkasan Statistik */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--line)] bg-[var(--positive-bg)]/30 px-3 py-2.5 min-[720px]:py-3.5 min-[720px]:px-5 min-[1100px]:h-12 min-[1100px]:px-4 min-[1100px]:py-0">
        <div className="flex items-center gap-2">
          <span className="flex items-center justify-center text-[var(--accent)]">
            <Activity aria-hidden="true" className="h-3.5 w-3.5" />
          </span>
          <div className="min-[1100px]:flex min-[1100px]:items-center min-[1100px]:gap-3">
            <h2 className="text-xs font-semibold tracking-tight text-[var(--ink)]">
              Riwayat TDS
            </h2>
            <p className="mt-0.5 text-[10px] text-[var(--muted)] min-[1100px]:mt-0">
              Rata-rata per 4 jam · WIB
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-3 text-[10px]">
          <div className="py-1">
            <span className="text-[var(--muted)]">Rata-rata </span>
            <strong className="font-semibold text-[var(--ink)]">{formatPpm(avgTds)} ppm</strong>
          </div>
          <div className="hidden py-1 sm:block">
            <span className="text-[var(--muted)]">Rentang </span>
            <strong className="font-semibold text-[var(--ink)]">
              {formatPpm(minTds)}–{formatPpm(maxTds)}
            </strong>
          </div>
        </div>
      </div>

      <div className="px-3 pb-3 min-[720px]:px-5 min-[720px]:pb-4">
        <div className="grid grid-cols-[24px_minmax(0,1fr)] gap-2 pt-3">
          <div aria-hidden="true" className="relative h-28 text-right text-[9px] tabular-nums text-[var(--muted)]/70 min-[720px]:h-36">
            <span className="absolute right-0 top-5 -translate-y-1/2">{MAX_SCALE}</span>
            <span className="absolute right-0 top-[calc(50%_+_10px)] -translate-y-1/2">{Math.round(MAX_SCALE / 2)}</span>
            <span className="absolute bottom-0 right-0 translate-y-1/2">0</span>
          </div>
        <div role="group" aria-label="Riwayat TDS per empat jam" className="relative grid grid-cols-6 gap-2">
          <div aria-hidden="true" className="pointer-events-none absolute inset-x-0 bottom-6 top-5 flex flex-col justify-between"><span className="border-t border-[var(--line)]/30" /><span className="border-t border-[var(--line)]/30" /><span className="border-t border-[var(--line)]/60" /></div>
          {periods.map(point => {
            const isSelected = selected.timestamp === point.timestamp;
            const percent = point.tds === undefined ? 0 : Math.min(100, Math.max(0, point.tds / MAX_SCALE * 100));
            return <div key={point.timestamp} className="relative z-10 min-w-0 text-center">
              {point.tds === undefined ? <div className="relative h-28 min-[720px]:h-36" aria-label={`Periode ${point.time} WIB: tidak ada rekaman tersimpan`}><span className="absolute inset-x-0 bottom-1 text-[10px] text-[var(--muted)]">—</span></div> : <button type="button" onClick={() => setSelected(point.timestamp)} aria-pressed={isSelected} aria-label={`Rata-rata TDS periode ${point.time} WIB: ${formatPpm(point.tds)} ppm dari ${point.count} sampel`} className="group relative block h-28 w-full rounded-md focus-visible:outline-2 focus-visible:outline-[var(--accent)] min-[720px]:h-36">
                <span aria-hidden="true" className="absolute inset-x-0 bottom-0 top-5">
                  <span className={`absolute bottom-0 left-1/2 w-5 -translate-x-1/2 rounded-md transition-[height,background-color] duration-300 motion-reduce:transition-none min-[720px]:w-7 ${isSelected ? "bg-[var(--accent)]" : "bg-[var(--accent)]/45 group-hover:bg-[var(--accent)]/75"}`} style={{ height: `${percent}%` }} />
                  <span className={`absolute left-1/2 -translate-x-1/2 whitespace-nowrap text-[10px] font-medium tabular-nums ${isSelected ? "text-[var(--accent)]" : "text-[var(--muted)]"}`} style={{ bottom: `calc(${percent}% + 4px)` }}>{formatPpm(point.tds)}</span>
                </span>
              </button>}
              <span className={`mt-2 block h-4 whitespace-nowrap text-[9px] leading-4 tabular-nums min-[720px]:text-[10px] ${isSelected ? "font-semibold text-[var(--accent)]" : "text-[var(--muted)]"}`}>{point.time}</span>
            </div>;
          })}
        </div>
        </div>

        {/* 3. Panel Inspeksi Terintegrasi (Menggantikan Modal Popup yang Mengganggu) */}
        <div className="mt-4 hidden min-w-0 flex-col gap-3 border-t border-[var(--line)] pt-3 lg:flex">
          <div className="flex min-w-0 items-start gap-3">
            <div className="flex shrink-0 flex-col gap-1 text-[var(--accent)]">
              <span className="text-[10px] text-[var(--muted)]">
                Periode WIB
              </span>
              <strong className="whitespace-nowrap text-[11px] font-semibold leading-none tabular-nums">
                {selected.time}
              </strong>
            </div>

            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-baseline gap-x-2 gap-y-1">
                <strong className="whitespace-nowrap text-base font-semibold tracking-tight text-[var(--ink)] tabular-nums">
                  {formatPpm(selected.tds)} ppm
                </strong>

                {prevPoint && (
                  <span
                    className={`inline-flex items-center gap-0.5 text-[10px] font-semibold ${
                      delta >= 0 ? "text-[var(--accent)]" : "text-[var(--warning-ink)]"
                    }`}
                  >
                    {delta >= 0 ? (
                      <ArrowUpRight className="h-3 w-3" />
                    ) : (
                      <ArrowDownRight className="h-3 w-3" />
                    )}
                    {delta > 0 ? "+" : ""}{formatPpm(delta)} ppm
                  </span>
                )}
              </div>

              <p className="mt-1 break-words text-[11px] leading-relaxed text-[var(--muted)]">
                {!selected.calibrated ? "Pembacaan sementara. Kalibrasi sensor sebelum mengatur nutrisi." : isIdeal
                  ? "Kadar nutrisi optimal. Tidak perlu injeksi AB Mix tambahan."
                  : selected.tds < IDEAL_MIN
                    ? "Di bawah target. Tambahkan dosis AB Mix bertahap."
                    : "Melebihi target. Tambahkan air baku untuk pengenceran."}
              </p>
            </div>
          </div>

          {/* Status Badge Kanan */}
          <div className="flex items-center self-start">
            <span
              className={`inline-flex items-center gap-1.5 text-[10px] font-medium ${
                selected.calibrated && isIdeal
                  ? "text-[var(--accent)]"
                  : "text-[var(--warning-ink)]"
              }`}
            >
              {selected.calibrated && isIdeal ? (
                <CheckCircle2 className="h-3.5 w-3.5 text-[var(--accent)]" />
              ) : (
                <Info className="h-3.5 w-3.5 text-amber-600" />
              )}
              {!selected.calibrated ? "Belum kalibrasi" : isIdeal ? "Nutrisi Ideal" : "Perlu Koreksi"}
            </span>
          </div>
        </div>
        <p className="mt-2 hidden text-[10px] leading-relaxed text-[var(--muted)] lg:block">Rata-rata sampel per menit hari ini · WIB. Periode kosong belum memiliki data.</p>
      </div>
    </article>
  );
}
