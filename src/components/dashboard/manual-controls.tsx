import type { Output } from "@/lib/mqtt-protocol";
import { activePlant, type PlantState, type ProfileUpdate } from "@/lib/plant-settings";
import { LockKeyhole, Minus, Power, SlidersHorizontal } from "lucide-react";
import { dosingOutputs } from "./data";

type ManualControlsProps = {
  operatorCode: string;
  onRequestAccess: () => void;
  plants?: PlantState;
  calibrationActive?: boolean;
  highlighted?: string;
  activeOutput: string | null;
  activeOutputs?: string[];
  pendingOutput: string | null;
  connected: boolean;
  controlMessage: string;
  onRun: (id: Output, code: string, settings?: ProfileUpdate) => void;
};

const mainValves = [
  { id: "valve-out", label: "Kurangi Air", pin: "IN2", icon: Minus },
];

export function ManualControls({ activeOutput, activeOutputs, pendingOutput, connected, plants, controlMessage, onRun, highlighted, operatorCode: code, onRequestAccess, calibrationActive = false }: ManualControlsProps) {
  const isBusy = !connected || Boolean(pendingOutput) || calibrationActive;
  function run(output: Output) { if (!code) { onRequestAccess(); return; } onRun(output, code); }
  const profile = activePlant(plants);
  const activeSet = new Set(activeOutputs ?? (activeOutput === "ab" ? ["a", "b"] : activeOutput ? [activeOutput] : []));
  const abPartial = activeSet.has("a") !== activeSet.has("b");
  const pumpActive = ["a", "b", "ab", "up", "down"].some(output => activeSet.has(output)) || ["a", "b", "ab", "up", "down"].includes(activeOutput ?? "");
  const valveActive = activeOutput === "valve-out";
  const manualBusy = isBusy || profile?.mode !== "manual";
  const budget = plants?.budget;
  const automationArmed = profile?.mode === "automatic" && plants?.armed === true;

  return (
    <article aria-label="Pusat kendali tandon" className="overflow-hidden rounded-md border border-[var(--line)] bg-[var(--surface)] min-[1100px]:rounded-none min-[1100px]:border-0 min-[1100px]:border-l min-[1100px]:border-[var(--line)]">
      <div className="flex items-center justify-between border-b border-[var(--line)] bg-[var(--positive-bg)]/30 px-3 py-1 min-[720px]:px-4 min-[1100px]:h-12 min-[1100px]:py-0">
        <h2 className="flex items-center gap-2 text-xs font-semibold text-[var(--ink)]"><SlidersHorizontal aria-hidden="true" className="h-3.5 w-3.5 text-[var(--accent)]" />Kontrol</h2>
        <button type="button" aria-haspopup="dialog" onClick={onRequestAccess} className="flex min-h-8 items-center gap-1.5 text-[11px] font-medium text-[var(--accent)]"><LockKeyhole aria-hidden="true" className="h-3.5 w-3.5" />Akses & status</button>
      </div>
      {connected && profile && <div className="flex items-center justify-between gap-2 border-b border-[var(--line)] px-3 py-1 min-[720px]:px-4">
        <p role="status" className="text-[11px] font-medium text-[var(--muted)]">{automationArmed ? "Otomatis" : profile.mode === "automatic" ? "Otomatis dijeda" : "Manual"}</p>
        {profile.mode === "automatic" && !automationArmed && <button type="button" onClick={onRequestAccess} className="min-h-9 rounded-md px-2 text-[11px] font-semibold text-[var(--accent)]">Aktifkan</button>}
      </div>}
      {controlMessage && <p role="status" className="px-4 pt-2 text-[10px] leading-relaxed text-[var(--muted)]">{controlMessage}</p>}
      {/* Bagian 1: Dosing Pumps (Pompa Nutrisi / pH) */}
      <div className="px-3 py-2.5 min-[720px]:px-4">
        <div className="mb-2 flex items-center justify-between px-0.5">
          <span className="text-[10px] font-medium text-[var(--muted)]">
            Pompa nutrisi & pH
          </span>
          {abPartial && <span role="status" className="text-[10px] text-[var(--warning-ink)]">AB belum lengkap</span>}
        </div>

        <div className="divide-y divide-[var(--line)]">
          {dosingOutputs.map(({ id, label, pin, icon: OutputIcon }) => {
            const active = id === "ab" ? activeOutput === "ab" || activeSet.has("a") || activeSet.has("b") : activeSet.has(id) || activeOutput === id;

            const limit = id === "ab" ? profile?.limitAbMinutes : id === "up" ? profile?.limitUpMinutes : profile?.limitDownMinutes;
            const used = id === "ab" ? budget?.abMs : id === "up" ? budget?.upMs : budget?.downMs;
            const percent = limit && used !== undefined ? Math.min(100, used / (limit * 60000) * 100) : 0;
            const exhausted = limit !== undefined && (limit === 0 || (used !== undefined && used >= limit * 60000));
            return (
              <button
                key={id}
                id={`control-${id}`}
                style={highlighted === `control-${id}` ? { outline: "2px solid var(--accent)", outlineOffset: 4, scrollMargin: 100 } : undefined}
                type="button"
                aria-pressed={active}
                aria-label={active ? `${label} aktif. Klik lagi untuk berhenti.` : label}
                disabled={manualBusy || (!active && (exhausted || budget?.clockReady === false)) || (pumpActive && !active)}
                onClick={() => run(id as Output)}
                className={`group relative flex min-h-12 w-full items-center gap-3 px-1 py-2 text-left transition-colors ${
                  active
                    ? "border-[var(--action-bg)] bg-[var(--action-bg)] text-[var(--on-action)]"
                    : "text-[var(--ink)] enabled:hover:bg-[var(--control-dose-hover)] disabled:cursor-not-allowed disabled:opacity-45"
                }`}
              >
                {budget?.clockReady && limit !== undefined && <span aria-hidden="true" className="pointer-events-none absolute inset-y-0 left-0 bg-[var(--accent)]/15 transition-[width] duration-700" style={{ width: `${percent}%` }} />}
                {/* Baris Atas: Ikon & Badge ON/OFF */}
                <div className="contents">
                  <span
                    className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-md transition-colors ${
                      active
                        ? "bg-[var(--on-action)]/10 text-[var(--on-action)]"
                        : "text-[var(--accent)]"
                    }`}
                  >
                    <OutputIcon className="h-4 w-4" />
                  </span>

                  {/* Indikator Sakelar ON / OFF */}
                  <span
                    className={`relative order-3 ml-auto inline-flex items-center gap-1 px-2 py-0.5 text-[10px] font-medium transition-colors ${
                      active
                        ? "text-[var(--on-action)]"
                        : "text-[var(--muted)]"
                    }`}
                  >
                    <i
                      className={`h-1.5 w-1.5 rounded-md ${
                        active ? "bg-[var(--on-action)]" : "bg-neutral-400"
                      }`}
                    />
                    {!connected ? "—" : active ? "ON" : pendingOutput === id ? "Menghubungkan" : "OFF"}
                  </span>
                </div>

                {/* Baris Bawah: Nama Output & Pin Relay */}
                <div className="relative order-2 flex flex-1 items-center justify-between">
                  <div>
                    <strong
                      className={`block text-xs font-semibold leading-tight ${
                        active ? "text-[var(--on-action)]" : "text-[var(--ink)]"
                      }`}
                    >
                      {label}
                    </strong>
                    {budget?.clockReady && limit !== undefined && used !== undefined && <small className="mt-0.5 block text-[10px] text-[var(--muted)]">{(used / 60000).toLocaleString("id-ID", { maximumFractionDigits: 1 })} / {limit} menit</small>}
                    <small
                      className={`mt-0.5 hidden text-[10px] font-medium min-[720px]:block ${
                        active ? "text-[var(--on-action)]/75" : "text-[var(--muted)]"
                      }`}
                    >
                      Relay {pin}
                    </small>
                  </div>

                  <Power
                    className={`hidden min-[720px]:block h-3.5 w-3.5 transition-colors ${
                      active
                        ? "text-[var(--on-action)]"
                        : "text-[var(--muted)] group-enabled:group-hover:text-[var(--accent)]"
                    }`}
                  />
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* Bagian 2: Main Solenoid Valves (Aliran Air Utama) */}
      <div className="border-t border-[var(--line)] bg-[var(--control-valve-panel)] px-3 py-2.5 min-[720px]:p-3">
        <span className="mb-2 block px-0.5 text-[10px] font-medium text-[var(--muted)]">
          Aliran air
        </span>

        <div className="grid gap-2">
          {mainValves.map(({ id, label, pin, icon: ValveIcon }) => {
            const active = activeOutput === id;

            return (
              <button
                key={id}
                id={`control-${id}`}
                style={highlighted === `control-${id}` ? { outline: "2px solid var(--accent)", outlineOffset: 4, scrollMargin: 100 } : undefined}
                type="button"
                disabled={manualBusy || pumpActive || (valveActive && activeOutput !== id)}
                onClick={() => run(id as Output)}
                className={`group flex items-center justify-between min-h-11 rounded-md border px-2.5 py-2 min-[720px]:px-3 min-[720px]:py-2.5 text-left transition-all ${
                  active
                    ? "border-[var(--action-bg)] bg-[var(--action-bg)] text-[var(--on-action)]"
                    : "border-[var(--line)] bg-[var(--control-valve-bg)] text-[var(--ink)] enabled:hover:border-[var(--accent)]/40 enabled:hover:bg-[var(--control-valve-hover)] disabled:cursor-not-allowed disabled:opacity-45"
                }`}
              >
                <div className="flex items-center gap-2.5">
                  <span
                    className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-md ${
                      active
                        ? "bg-[var(--on-action)]/10 text-[var(--on-action)]"
                        : "bg-[var(--control-valve-hover)] text-[var(--accent)]"
                    }`}
                  >
                    <ValveIcon className="h-3.5 w-3.5" />
                  </span>
                  <div>
                    <strong
                      className={`block text-[11px] font-semibold leading-none ${
                        active ? "text-[var(--on-action)]" : "text-[var(--ink)]"
                      }`}
                    >
                      {label}
                    </strong>
                    <small
                      className={`mt-1 block text-[9px] font-medium ${
                        active ? "text-[var(--on-action)]/75" : "text-[var(--muted)]"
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
                      ? "bg-[var(--on-action)]/10 text-[var(--on-action)]"
                      : "bg-[var(--surface-soft)] text-[var(--muted)]"
                  }`}
                >
                  <i
                    className={`h-1.5 w-1.5 rounded-md ${
                      active ? "bg-[var(--on-action)]" : "bg-neutral-300"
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
