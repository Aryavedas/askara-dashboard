import { useState } from "react";
import type { Output } from "@/lib/mqtt-protocol";
import { Minus, Plus, Power, SlidersHorizontal } from "lucide-react";
import { dosingOutputs } from "./data";

type ManualControlsProps = {
  highlighted?: string;
  activeOutput: string | null;
  pendingOutput: string | null;
  connected: boolean;
  autoFillEnabled: boolean;
  controlMessage: string;
  onRun: (id: Output, code: string) => void;
};

const mainValves = [
  { id: "valve-in", label: "Isi Air", pin: "IN1", icon: Plus },
  { id: "valve-out", label: "Kurangi Air", pin: "IN2", icon: Minus },
];

export function ManualControls({ activeOutput, pendingOutput, connected, autoFillEnabled, controlMessage, onRun, highlighted }: ManualControlsProps) {
  const [code, setCode] = useState("");
  const isBusy = !connected || Boolean(pendingOutput) || !code;

  return (
    <article className="overflow-hidden rounded-2xl border border-[var(--line)] bg-[var(--surface)]">
      {/* Header Panel */}
      <div className="flex items-center justify-between border-b border-[var(--line)] bg-[var(--positive-bg)]/55 px-3 py-2.5 min-[720px]:px-4 min-[720px]:py-3">
        <div className="flex items-center gap-2.5">
          <span className="flex h-6 w-6 min-[720px]:h-8 min-[720px]:w-8 items-center justify-center rounded-lg bg-[var(--control-dose-hover)] text-[var(--accent)]">
            <SlidersHorizontal className="h-4 w-4" />
          </span>
          <div>
            <h2 className="text-xs font-semibold tracking-tight text-[var(--ink)]">
              Kontrol manual
            </h2>
            <p className="mt-0.5 text-[10px] text-[var(--muted)]">
              Pulsa 2 detik · status dari ESP32
            </p>
          </div>
        </div>
      </div>

      <div className="space-y-2 border-b border-[var(--line)] px-3 py-2.5">
        <label className="block text-[11px] text-[var(--muted)]">Kode akses kontrol
          <input type="password" autoComplete="off" value={code} onChange={event => setCode(event.target.value)} placeholder="Akses operator" className="mt-1 block w-full rounded-lg border border-[var(--line)] bg-[var(--surface)] px-2 py-2 text-xs text-[var(--ink)]" />
        </label>
        <div className="flex flex-wrap gap-2">
          <button type="button" disabled={!connected || !code} onClick={() => onRun("stop", code)} className="rounded-lg border border-[var(--line)] px-3 py-2 text-xs font-semibold text-[var(--ink)] disabled:opacity-40">Hentikan semua</button>
          <button type="button" disabled={isBusy} onClick={() => onRun(autoFillEnabled ? "auto-off" : "auto-on", code)} className="rounded-lg border border-[var(--line)] px-3 py-2 text-xs text-[var(--ink)] disabled:opacity-40">Isi otomatis: {connected ? autoFillEnabled ? "ON" : "OFF" : "—"}</button>
        </div>
        <p role="status" className="text-[11px] text-[var(--muted)]">{controlMessage || (connected ? "Siap. Kontrol manual menonaktifkan pengisian otomatis." : "Kontrol terkunci · menunggu ESP32.")}</p>
      </div>
      {/* Bagian 1: Dosing Pumps (Pompa Nutrisi / pH) */}
      <div className="bg-[var(--control-dose-bg)]/55 p-2.5 min-[720px]:p-3">
        <div className="mb-2 flex items-center justify-between px-0.5">
          <span className="text-[10px] font-semibold tracking-wider text-[var(--muted)] uppercase">
            Pompa Dosing
          </span>
          <span className="text-[10px] font-medium text-[var(--muted)]">
            {!connected ? "Offline" : ["a", "b", "up", "down"].includes(activeOutput ?? "") ? "Sedang memompa…" : pendingOutput ? "Menghubungkan…" : "Siaga"}
          </span>
        </div>

        <div className="grid grid-cols-2 gap-2">
          {dosingOutputs.map(({ id, label, pin, icon: OutputIcon }) => {
            const active = activeOutput === id;

            return (
              <button
                key={id}
                id={`control-${id}`}
                style={highlighted === `control-${id}` ? { outline: "2px solid var(--accent)", outlineOffset: 4, scrollMargin: 100 } : undefined}
                type="button"
                disabled={isBusy}
                onClick={() => onRun(id as Output, code)}
                className={`group relative flex flex-col justify-between rounded-xl border p-2.5 min-[720px]:p-3 text-left transition-all ${
                  active
                    ? "border-[#2D5A3C] bg-[#2D5A3C] text-white"
                    : "border-[var(--line)]/90 bg-[var(--control-dose-bg)] text-[var(--ink)] hover:border-[#2D5A3C]/40 hover:bg-[var(--control-dose-hover)] disabled:cursor-not-allowed disabled:opacity-45"
                }`}
              >
                {/* Baris Atas: Ikon & Badge ON/OFF */}
                <div className="flex w-full items-center justify-between gap-2">
                  <span
                    className={`flex h-6 w-6 min-[720px]:h-8 min-[720px]:w-8 items-center justify-center rounded-lg transition-colors ${
                      active
                        ? "bg-white/15 text-white"
                        : "bg-[var(--surface)] text-[var(--accent)] ring-1 ring-[var(--line)]/70 group-hover:bg-[var(--control-dose-hover)]"
                    }`}
                  >
                    <OutputIcon className="h-4 w-4" />
                  </span>

                  {/* Indikator Sakelar ON / OFF */}
                  <span
                    className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[9px] font-bold tracking-wide uppercase transition-colors ${
                      active
                        ? "bg-emerald-400/20 text-emerald-200 ring-1 ring-emerald-400/40"
                        : "bg-[var(--line)]/70 text-[var(--muted)]"
                    }`}
                  >
                    <i
                      className={`h-1.5 w-1.5 rounded-full ${
                        active ? "bg-emerald-300" : "bg-neutral-400"
                      }`}
                    />
                    {!connected ? "—" : active ? "ON" : pendingOutput === id ? "Menghubungkan" : "OFF"}
                  </span>
                </div>

                {/* Baris Bawah: Nama Output & Pin Relay */}
                <div className="mt-1.5 min-[720px]:mt-3 flex items-end justify-between">
                  <div>
                    <strong
                      className={`block text-xs font-semibold leading-tight ${
                        active ? "text-white" : "text-[var(--ink)]"
                      }`}
                    >
                      {label}
                    </strong>
                    <small
                      className={`mt-0.5 block text-[10px] font-medium ${
                        active ? "text-emerald-100/80" : "text-[var(--muted)]"
                      }`}
                    >
                      Relay {pin}
                    </small>
                  </div>

                  <Power
                    className={`hidden min-[720px]:block h-3.5 w-3.5 transition-colors ${
                      active
                        ? "text-emerald-300"
                        : "text-neutral-300 group-hover:text-[var(--accent)]"
                    }`}
                  />
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* Bagian 2: Main Solenoid Valves (Aliran Air Utama) */}
      <div className="border-t border-[var(--line)] bg-[var(--control-valve-panel)] p-2.5 min-[720px]:p-3">
        <span className="mb-2 block px-0.5 text-[10px] font-semibold tracking-wider text-[var(--muted)] uppercase">
          Katup Aliran Utama
        </span>

        <div className="grid grid-cols-2 gap-2">
          {mainValves.map(({ id, label, pin, icon: ValveIcon }) => {
            const active = activeOutput === id;

            return (
              <button
                key={id}
                id={`control-${id}`}
                style={highlighted === `control-${id}` ? { outline: "2px solid var(--accent)", outlineOffset: 4, scrollMargin: 100 } : undefined}
                type="button"
                disabled={isBusy}
                onClick={() => onRun(id as Output, code)}
                className={`group flex items-center justify-between min-h-11 rounded-xl border px-2.5 py-2 min-[720px]:px-3 min-[720px]:py-2.5 text-left transition-all ${
                  active
                    ? "border-[#2D5A3C] bg-[#2D5A3C] text-white"
                    : "border-[var(--line)] bg-[var(--control-valve-bg)] text-[var(--ink)] hover:border-[#2D5A3C]/40 hover:bg-[var(--control-valve-hover)] disabled:cursor-not-allowed disabled:opacity-45"
                }`}
              >
                <div className="flex items-center gap-2.5">
                  <span
                    className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-lg ${
                      active
                        ? "bg-white/15 text-white"
                        : "bg-[var(--control-valve-hover)] text-[var(--accent)]"
                    }`}
                  >
                    <ValveIcon className="h-3.5 w-3.5" />
                  </span>
                  <div>
                    <strong
                      className={`block text-[11px] font-semibold leading-none ${
                        active ? "text-white" : "text-[var(--ink)]"
                      }`}
                    >
                      {label}
                    </strong>
                    <small
                      className={`mt-1 block text-[9px] font-medium ${
                        active ? "text-emerald-100/80" : "text-[var(--muted)]"
                      }`}
                    >
                      Pin {pin}
                    </small>
                  </div>
                </div>

                {/* Pill Status ON / OFF untuk Valve */}
                <span
                  className={`inline-flex items-center gap-1 rounded-md px-1.5 py-0.5 text-[9px] font-bold uppercase ${
                    active
                      ? "bg-white/20 text-white"
                      : "bg-[var(--surface-soft)] text-[var(--muted)]"
                  }`}
                >
                  <i
                    className={`h-1.5 w-1.5 rounded-full ${
                      active ? "bg-emerald-300" : "bg-neutral-300"
                    }`}
                  />
                  {!connected ? "—" : active ? "ON" : pendingOutput === id ? "Menghubungkan" : "OFF"}
                </span>
              </button>
            );
          })}
        </div>
      </div>
    </article>
  );
}
