import { useState } from "react";
import type { DeviceState, Output, CommandSettings } from "@/lib/mqtt-protocol";
import { DeviceDetails } from "./device-details";
import type { Reading } from "./use-telemetry";

function Hardware({ kind }: { kind: string }) {
  return <svg viewBox="0 0 320 200" className="h-full w-full" role="img" aria-label={`Ilustrasi ${kind}`}>
    <ellipse cx="160" cy="181" rx="85" ry="5" fill="#E5EAE6" />
    {kind === "ESP32" ? <g>
      <rect x="111" y="22" width="98" height="150" rx="10" fill="#25382E" />
      {Array.from({ length: 12 }, (_, i) => <g key={i} fill="#B4B7AD"><rect x="100" y={35 + i * 10} width="11" height="4" rx="1" /><rect x="209" y={35 + i * 10} width="11" height="4" rx="1" /></g>)}
      <rect x="125" y="36" width="70" height="65" rx="4" fill="#CFD4D0" /><path d="M133 48h46v9h-37v9h37v9h-37" stroke="#697B70" fill="none" strokeWidth="3" />
      <rect x="135" y="115" width="48" height="28" rx="3" fill="#18241D" /><rect x="146" y="159" width="27" height="16" rx="3" fill="#B8C3BC" />
    </g> : kind === "Pompa & Relay" ? <g>
      <rect x="42" y="75" width="148" height="76" rx="6" fill="#254D37" />
      {[0, 1, 2, 3].map(i => <g key={i}><rect x={51 + i * 33} y="86" width="27" height="42" rx="3" fill="#297DB8" /><rect x={54 + i * 33} y="134" width="20" height="10" fill="#B7C8A1" /></g>)}
      <path d="M191 107h29v-40h48v20" stroke="#6D9481" strokeWidth="5" fill="none" /><rect x="227" y="96" width="45" height="51" rx="8" fill="#333D37" /><circle cx="249" cy="116" r="23" fill="#E1E7E3" stroke="#97ADA0" strokeWidth="3" /><circle cx="249" cy="116" r="12" fill="none" stroke="#72917C" strokeWidth="5" />
    </g> : <g>
      <path d="M104 85C85 33 205 21 211 71v40" fill="none" stroke="#2B3D32" strokeWidth="5" />
      {kind === "DS18B20" ? <><rect x="193" y="100" width="32" height="69" rx="15" fill="#C4CECA" /><path d="M202 110v47" stroke="white" strokeWidth="3" /><rect x="193" y="91" width="32" height="22" rx="4" fill="#35483D" /></> : <><rect x="192" y="99" width="34" height="57" rx="6" fill={kind === "pH" ? "#376C7F" : "#35483D"} /><path d="M202 152v18m14-18v18" stroke="#B6C9BC" strokeWidth="5" /></>}
      <rect x="54" y="85" width="92" height="65" rx="5" fill="#285E49" /><circle cx="126" cy="100" r="6" fill="#DBD4B3" /><rect x="71" y="102" width="31" height="25" rx="3" fill="#203B2D" /><path d="M64 140h70M63 94h38" stroke="#93AF99" strokeWidth="2" />
    </g>}
  </svg>;
}

export function DevicesPanel({ reading, connected, controlsConnected, simulated, highlighted, deviceState, pendingOutput, controlMessage, sendCommand, operatorCode, onRequestAccess }: { operatorCode: string; onRequestAccess: () => void; highlighted?: string; simulated: boolean; reading: Reading | null; connected: boolean; controlsConnected: boolean; deviceState: DeviceState | null; pendingOutput: string | null; controlMessage: string; sendCommand: (output: Output, code: string, settings?: CommandSettings) => void }) {
  const [selectedKey, setSelectedKey] = useState<string | null>(null);
  const devices = [
    { key: "esp32", name: "ESP32", description: "Pengendali utama", pin: "I²C · GPIO21 / 22", metric: simulated ? "Simulasi" : connected ? "Data diterima" : "Belum terhubung" },
    { key: "tds", name: "TDS", description: "Sensor kepekatan nutrisi", pin: "ADS1115 · A1", metric: reading?.tds !== undefined ? `${reading.tds.toFixed(0)} ppm` : "— ppm" },
    { key: "ph", name: "pH", description: "Sensor keasaman air", pin: "ADS1115 · A0", metric: reading?.ph !== undefined ? `${reading.ph.toFixed(2)} pH` : reading ? "Belum kalibrasi" : "— pH" },
    { key: "temperature", name: "DS18B20", description: "Sensor suhu air", pin: "GPIO4 · D4", metric: reading?.temperature !== undefined ? `${reading.temperature.toFixed(1)} °C` : "— °C" },
    { key: "level", name: "Pelampung", description: "Mendeteksi batas air tandon", pin: "GPIO27", metric: deviceState?.levelCalibrated ? deviceState.waterLevel ?? "Menunggu pembacaan" : "Perlu kalibrasi" },
    { key: "relay", name: "Pompa & Relay", description: "Empat kanal pompa dosis", pin: "Relay · IN5–IN8", metric: "A · B · pH Up · pH Down" },
  ];
  const selected = devices.find(device => device.key === selectedKey);
  return <><section aria-label="Perangkat sistem" className="divide-y divide-[var(--line)] overflow-hidden rounded-md border border-[var(--line)] bg-[var(--surface)]">{devices.map(device => <button type="button" id={`device-${device.key}`} key={device.name} aria-haspopup="dialog" onClick={() => setSelectedKey(device.key)} style={highlighted === `device-${device.key}` ? { outline: "2px solid var(--accent)", outlineOffset: 4 } : undefined} className="flex w-full items-center gap-3 px-3 py-3 text-left transition-colors hover:bg-[var(--surface-soft)] focus-visible:outline-[var(--accent)] min-[720px]:gap-5 min-[720px]:px-5">
    <div className="relative h-20 w-20 shrink-0 sm:h-24 sm:w-24 rounded-md bg-[var(--surface-soft)]/70"><div className="absolute inset-1"><Hardware kind={device.name} /></div></div>
    <div className="min-w-0 flex-1 min-[720px]:grid min-[720px]:grid-cols-[minmax(0,1fr)_minmax(0,1fr)_auto] min-[720px]:items-center min-[720px]:gap-4"><div><h2 className="text-xs font-semibold text-[var(--ink)] sm:text-sm">{device.name}</h2><p className="mt-1 text-[11px] text-[var(--muted)] sm:text-xs">{device.description}</p><p className="mt-1 text-[10px] text-[var(--muted)]">{device.pin}</p></div><div><p className="mt-1 text-xs font-medium text-[var(--accent)]">{device.metric}</p><p className="mt-1 hidden text-[10px] text-[var(--muted)] min-[720px]:block">{device.key === "relay" ? "Status belum tersedia" : simulated ? "Simulasi" : connected ? "Data diterima" : "Menunggu ESP32"}</p></div><span className="mt-2 block text-[10px] font-medium text-[var(--accent)] min-[720px]:mt-0">{device.key === "ph" || device.key === "tds" || device.key === "level" ? "Detail & kalibrasi" : "Informasi komponen"} →</span></div>
  </button>)}</section>{selected && <DeviceDetails operatorCode={operatorCode} onRequestAccess={onRequestAccess} key={selected.key} device={selected} reading={reading} connected={controlsConnected && connected} deviceState={deviceState} pendingOutput={pendingOutput} controlMessage={controlMessage} onRun={sendCommand} onClose={() => setSelectedKey(null)} />}</>;
}
