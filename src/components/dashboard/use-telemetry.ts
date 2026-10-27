"use client";
import { useEffect, useState } from "react";
export type Reading = { ph: number; tds: number; temperature: number; waterFull: boolean; timestamp: string };
const simulated = process.env.NEXT_PUBLIC_TELEMETRY_MODE !== "real";
function sample(index: number, timestamp: number): Reading {
  return {
    ph: Number((6.1 + Math.sin(index / 4) * 0.5).toFixed(2)),
    tds: Math.round(820 + Math.sin(index / 5) * 105),
    temperature: Number((26 + Math.sin(index / 7) * 2).toFixed(1)),
    waterFull: index % 40 < 32,
    timestamp: new Date(timestamp).toISOString(),
  };
}
export function useTelemetry() {
  const [reading, setReading] = useState<Reading | null>(null);
  const [history, setHistory] = useState<Reading[]>([]);
  const [connected, setConnected] = useState(false);
  useEffect(() => {
    if (simulated) {
      let index = 29;
      const initial = window.setTimeout(() => {
        const now = Date.now();
        const points = Array.from({ length: 30 }, (_, i) => sample(i, now - (29 - i) * 2000));
        setReading(points[29]);
        setHistory(points);
        setConnected(true);
      }, 0);
      const interval = window.setInterval(() => {
        const next = sample(++index, Date.now());
        setReading(next);
        setHistory(previous => [...previous.slice(-29), next]);
      }, 2000);
      return () => { clearTimeout(initial); clearInterval(interval); };
    }
    const controller = new AbortController();
    let timer: ReturnType<typeof setTimeout>;
    async function poll() {
      try {
        const response = await fetch("/api/telemetry", { cache: "no-store", signal: controller.signal });
        if (!response.ok) throw new Error("Unavailable");
        const data: Reading = await response.json();
        if (![data.ph, data.tds, data.temperature].every(Number.isFinite) || !Number.isFinite(Date.parse(data.timestamp))) throw new Error("Invalid reading");
        setReading(data);
        setConnected(Math.abs(Date.now() - Date.parse(data.timestamp)) < 15000);
        setHistory((previous) => previous.at(-1)?.timestamp === data.timestamp ? previous : [...previous.slice(-29), data]);
      } catch {
        if (!controller.signal.aborted) setConnected(false);
      } finally {
        if (!controller.signal.aborted) timer = setTimeout(poll, 2000);
      }
    }
    void poll();
    return () => { controller.abort(); clearTimeout(timer); };
  }, []);
  return { reading, history, connected, simulated };
}
