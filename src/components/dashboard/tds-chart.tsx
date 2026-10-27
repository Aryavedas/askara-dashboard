"use client";

import { Activity, ArrowDownRight, ArrowUpRight, CheckCircle2, Info } from "lucide-react";
import { useState } from "react";

const history = [
  { time: "00.00", tds: 776 },
  { time: "04.00", tds: 792 },
  { time: "08.00", tds: 806 },
  { time: "12.00", tds: 788 },
  { time: "16.00", tds: 816 },
  { time: "20.00", tds: 804 },
  { time: "24.00", tds: 822 },
];

const MIN_SCALE = 700;
const MAX_SCALE = 920;
const IDEAL_MIN = 750;
const IDEAL_MAX = 900;

export function TdsChart() {
  // Default memilih data terbaru (pukul 24.00) agar panel langsung informatif
  const [selected, setSelected] = useState<(typeof history)[number]>(
    history[history.length - 1],
  );

  const values = history.map((h) => h.tds);
  const avgTds = Math.round(values.reduce((a, b) => a + b, 0) / values.length);
  const maxTds = Math.max(...values);
  const minTds = Math.min(...values);

  const selectedIndex = history.findIndex((h) => h.time === selected.time);
  const prevPoint = selectedIndex > 0 ? history[selectedIndex - 1] : null;
  const delta = prevPoint ? selected.tds - prevPoint.tds : 0;

  const isIdeal = selected.tds >= IDEAL_MIN && selected.tds <= IDEAL_MAX;
  // Konversi TDS (ppm) ke estimasi EC (mS/cm) dengan faktor 500
  const estimatedEc = (selected.tds / 500).toFixed(2);

  return (
    <article className="overflow-hidden hidden md:block rounded-2xl border border-[var(--line)] bg-[var(--surface)] ">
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
              Target {IDEAL_MIN}–{IDEAL_MAX} ppm
            </p>
          </div>
        </div>

        {/* Mini KPI Pills */}
        <div className="flex items-center gap-1.5 text-[10px]">
          <div className="rounded-lg border border-[var(--line)]/80 bg-[var(--surface-soft)] px-2.5 py-1">
            <span className="text-[var(--muted)]">Rata-rata </span>
            <strong className="font-semibold text-[var(--ink)]">{avgTds} ppm</strong>
          </div>
          <div className="hidden rounded-lg border border-[var(--line)]/80 bg-[var(--surface-soft)] px-2.5 py-1 sm:block">
            <span className="text-[var(--muted)]">Rentang </span>
            <strong className="font-semibold text-[var(--ink)]">
              {minTds}–{maxTds}
            </strong>
          </div>
        </div>
      </div>

      {/* 2. Area Grafik dengan Garis Referensi & Zona Ideal */}
      <div className="p-3 min-[720px]:p-4 min-[720px]:px-5">
        <div className="relative flex h-[144px] min-[720px]:h-[196px] gap-2 pt-2 min-[720px]:pt-5">
          {/* Sumbu Y (Label Kiri) */}
          <div className="flex flex-col justify-between pb-6 text-right text-[9px] font-medium text-[var(--muted)] select-none">
            <span>900</span>
            <span>825</span>
            <span>750</span>
            <span>700</span>
          </div>

          {/* Kanvas Bar & Grid */}
          <div className="relative flex flex-1 items-end gap-2 pb-6">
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
            {history.map((point) => {
              const isSelected = selected.time === point.time;
              const pct = Math.min(
                100,
                Math.max(12, ((point.tds - MIN_SCALE) / (MAX_SCALE - MIN_SCALE)) * 100),
              );

              return (
                <button
                  key={point.time}
                  type="button"
                  onClick={() => setSelected(point)}
                  aria-label={`TDS pukul ${point.time}: ${point.tds} ppm`}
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
                    {point.tds}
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
                    className={`absolute -bottom-5 text-[10px] transition-colors ${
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

        {/* 3. Panel Inspeksi Terintegrasi (Menggantikan Modal Popup yang Mengganggu) */}
        <div className="mt-2 min-[720px]:mt-3 flex flex-col justify-between gap-2 rounded-xl border border-[var(--line)]/80 bg-[var(--surface-soft)]/70 p-3 min-[560px]:flex-row min-[560px]:items-center">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 shrink-0 flex-col items-center justify-center rounded-lg bg-[var(--surface)] text-[var(--accent)]  ring-1 ring-[var(--line)]/80">
              <span className="text-[8px] font-semibold text-[var(--muted)] uppercase">
                Jam
              </span>
              <strong className="text-[11px] font-bold leading-none">
                {selected.time}
              </strong>
            </div>

            <div>
              <div className="flex items-center gap-2">
                <strong className="text-base font-bold tracking-tight text-[var(--ink)]">
                  {selected.tds} ppm
                </strong>
                <span className="rounded bg-[var(--line)]/70 px-1.5 py-0.5 text-[10px] font-semibold text-[var(--muted)]">
                  ≈ {estimatedEc} mS/cm
                </span>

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
                    {delta > 0 ? `+${delta}` : delta} ppm
                  </span>
                )}
              </div>

              <p className="mt-0.5 text-[11px] text-[var(--muted)]">
                {isIdeal
                  ? "Kadar nutrisi optimal. Tidak perlu injeksi AB Mix tambahan."
                  : selected.tds < IDEAL_MIN
                    ? "Di bawah target. Tambahkan dosis AB Mix bertahap."
                    : "Melebihi target. Tambahkan air baku untuk pengenceran."}
              </p>
            </div>
          </div>

          {/* Status Badge Kanan */}
          <div className="flex shrink-0 items-center self-start min-[560px]:self-center">
            <span
              className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[10px] font-semibold ${
                isIdeal
                  ? "border border-emerald-200 bg-[var(--positive-bg)] text-[var(--accent)]"
                  : "border border-amber-200 bg-[var(--warning-bg)] text-[var(--warning-ink)]"
              }`}
            >
              {isIdeal ? (
                <CheckCircle2 className="h-3.5 w-3.5 text-[var(--accent)]" />
              ) : (
                <Info className="h-3.5 w-3.5 text-amber-600" />
              )}
              {isIdeal ? "Nutrisi Ideal" : "Perlu Koreksi"}
            </span>
          </div>
        </div>
      </div>
    </article>
  );
}