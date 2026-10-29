"use client";

import { Activity, ArrowDownRight, ArrowUpRight, CheckCircle2, Info } from "lucide-react";
import { useState } from "react";
import type { Reading } from "./use-telemetry";
import { tdsPeriods } from "./tds-periods";

const IDEAL_MIN = 750;
const IDEAL_MAX = 900;
const formatPpm = (value: number) => Math.round(value).toLocaleString("id-ID");

export function TdsChart({ readings }: { readings: Reading[] }) {
  const periods = tdsPeriods(readings);
  const history = periods.filter((point): point is typeof point & { tds: number } => point.tds !== undefined);
  const [selection, setSelected] = useState<string | null>(null);
  const selected = history.find(point => point.timestamp === selection) ?? history.at(-1);
  if (!selected) return <article className="hidden rounded-2xl border border-[var(--line)] bg-[var(--surface)] p-4 text-xs text-[var(--muted)] md:block">Riwayat TDS muncul setelah ESP32 mengirim data.</article>;
  const MIN_SCALE = 0;
  const MAX_SCALE = Math.ceil(Math.max(1000, ...history.map(point => point.tds)) / 100) * 100;

  const values = history.map((h) => h.tds);
  const avgTds = Math.round(values.reduce((a, b) => a + b, 0) / values.length);
  const maxTds = Math.max(...values);
  const minTds = Math.min(...values);

  const selectedIndex = history.findIndex((h) => h.timestamp === selected.timestamp);
  const prevPoint = selectedIndex > 0 ? history[selectedIndex - 1] : null;
  const delta = prevPoint ? Math.round(selected.tds - prevPoint.tds) : 0;

  const isIdeal = selected.tds >= IDEAL_MIN && selected.tds <= IDEAL_MAX;

  return (
    <article className="min-w-0 overflow-hidden hidden md:block rounded-2xl border border-[var(--line)] bg-[var(--surface)] ">
      {/* 1. Header & Ringkasan Statistik */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--line)] px-3 py-2.5 min-[720px]:py-3.5 min-[720px]:px-5">
        <div className="flex items-center gap-2.5">
          <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#2D5A3C]/10 text-[var(--accent)]">
            <Activity className="h-4 w-4" />
          </span>
          <div>
            <h2 className="text-xs font-semibold tracking-tight text-[var(--ink)]">
              Riwayat TDS
            </h2>
            <p className="mt-0.5 text-[10px] text-[var(--muted)]">
              Rata-rata per 4 jam · WIB
            </p>
          </div>
        </div>

        {/* Mini KPI Pills */}
        <div className="flex flex-wrap items-center gap-1.5 text-[10px]">
          <div className="rounded-lg border border-[var(--line)]/80 bg-[var(--surface-soft)] px-2.5 py-1">
            <span className="text-[var(--muted)]">Rata-rata </span>
            <strong className="font-semibold text-[var(--ink)]">{formatPpm(avgTds)} ppm</strong>
          </div>
          <div className="hidden rounded-lg border border-[var(--line)]/80 bg-[var(--surface-soft)] px-2.5 py-1 sm:block">
            <span className="text-[var(--muted)]">Rentang </span>
            <strong className="font-semibold text-[var(--ink)]">
              {formatPpm(minTds)}–{formatPpm(maxTds)}
            </strong>
          </div>
        </div>
      </div>

      {/* 2. Area Grafik dengan Garis Referensi & Zona Ideal */}
      <div className="p-3 min-[720px]:p-4 min-[720px]:px-5">
        <div className="overflow-x-auto">
        <div className="relative flex h-[144px] min-w-[420px] min-[720px]:h-[196px] gap-2 pt-2 min-[720px]:pt-5">
          {/* Sumbu Y (Label Kiri) */}
          <div className="flex flex-col justify-between pb-6 text-right text-[9px] font-medium text-[var(--muted)] select-none">
            <span>{MAX_SCALE}</span>
            <span>{Math.round(MAX_SCALE * 2 / 3)}</span>
            <span>{Math.round(MAX_SCALE / 3)}</span>
            <span>0</span>
          </div>

          {/* Kanvas Bar & Grid */}
          <div className="relative flex min-w-0 flex-1 items-end gap-2 pb-6">
            {/* Background Grid Lines */}
            <div className="pointer-events-none absolute inset-x-0 top-0 bottom-6 flex flex-col justify-between">
              <div className="border-b border-dashed border-emerald-500/30" />
              <div className="border-b border-dashed border-[var(--line)]" />
              <div className="border-b border-dashed border-emerald-500/30" />
              <div className="border-b border-[var(--line)]" />
            </div>

            {/* Highlight Zona Ideal (750 - 900 ppm) */}
            <div
              className="pointer-events-none absolute inset-x-0 rounded-lg bg-[#2D5A3C]/[0.03]"
              style={{
                top: `${((MAX_SCALE - IDEAL_MAX) / (MAX_SCALE - MIN_SCALE)) * 100}%`,
                bottom: `calc(24px + ${((IDEAL_MIN - MIN_SCALE) / (MAX_SCALE - MIN_SCALE)) * 100}%)`,
              }}
            />

            {/* Batang Grafik */}
            {periods.map((point) => {
              if (point.tds === undefined) return <div key={point.timestamp} className="relative z-10 flex h-full min-w-0 flex-1 flex-col items-center justify-end" aria-label={`Periode ${point.time} WIB: belum ada data`}><span className="mb-1.5 px-1 py-0.5 text-[10px] text-[var(--muted)]">—</span><span className="w-full max-w-[38px] flex-1 rounded-xl border border-dashed border-[var(--line)]" /><span className="absolute -bottom-5 whitespace-nowrap text-[9px] tabular-nums text-[var(--muted)]">{point.time}</span></div>;
              const isSelected = selected.timestamp === point.timestamp;
              const pct = Math.min(
                100,
                Math.max(12, ((point.tds - MIN_SCALE) / (MAX_SCALE - MIN_SCALE)) * 100),
              );

              return (
                <button
                  key={point.timestamp}
                  type="button"
                  onClick={() => setSelected(point.timestamp)}
                  aria-label={`Rata-rata TDS periode ${point.time} WIB: ${formatPpm(point.tds)} ppm`}
                  className="group relative z-10 flex h-full min-w-0 flex-1 flex-col items-center justify-end focus-visible:outline-none"
                >
                  {/* Nilai PPM di atas batang */}
                  <span
                    className={`mb-1.5 rounded px-1 py-0.5 text-[10px] font-bold transition-all ${
                      isSelected
                        ? "bg-[#2D5A3C] text-white "
                        : "text-[var(--muted)] group-hover:text-[var(--ink)]"
                    }`}
                  >
                    {formatPpm(point.tds)}
                  </span>

                  {/* Track & Bar */}
                  <span
                    className={`relative flex w-full max-w-[38px] flex-1 items-end overflow-hidden rounded-xl p-1 transition-colors ${
                      isSelected
                        ? "bg-[#2D5A3C]/12 ring-1 ring-[#2D5A3C]/30"
                        : "bg-[var(--surface-soft)]/80 group-hover:bg-[var(--line)]/60"
                    }`}
                  >
                    <span
                      className={`w-full rounded-lg transition-all duration-300 ${
                        isSelected
                          ? "bg-[#2D5A3C]"
                          : "bg-[#65A34E]/75 group-hover:bg-[#2D5A3C]/80"
                      }`}
                      style={{ height: `${pct}%` }}
                    />
                  </span>

                  {/* Label Jam di Bawah */}
                  <span
                    className={`absolute -bottom-5 whitespace-nowrap text-[9px] tabular-nums transition-colors ${
                      isSelected
                        ? "font-bold text-[var(--accent)]"
                        : "font-medium text-[var(--muted)] group-hover:text-[var(--ink)]"
                    }`}
                  >
                    {point.time}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        </div>

        {/* 3. Panel Inspeksi Terintegrasi (Menggantikan Modal Popup yang Mengganggu) */}
        <div className="mt-2 min-[720px]:mt-3 flex min-w-0 flex-col gap-3 rounded-xl border border-[var(--line)]/80 bg-[var(--surface-soft)]/70 p-3">
          <div className="flex min-w-0 items-start gap-3">
            <div className="flex min-h-11 shrink-0 flex-col items-center justify-center gap-1 rounded-lg bg-[var(--surface)] px-2.5 py-2 text-[var(--accent)] ring-1 ring-[var(--line)]/80">
              <span className="text-[8px] font-semibold text-[var(--muted)] uppercase">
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
              className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[10px] font-semibold ${
                selected.calibrated && isIdeal
                  ? "border border-emerald-200 bg-[var(--positive-bg)] text-[var(--accent)]"
                  : "border border-amber-200 bg-[var(--warning-bg)] text-[var(--warning-ink)]"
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
        <p className="mt-2 text-[10px] leading-relaxed text-[var(--muted)]">Rata-rata sampel per menit hari ini · WIB. Periode kosong belum memiliki data.</p>
      </div>
    </article>
  );
}
