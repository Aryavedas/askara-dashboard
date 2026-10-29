"use client";
import { useEffect, useState } from "react";
import { supabase } from "./supabase";
import { parseSupabaseReading, type Reading } from "./telemetry-reading";
import { mergeHistory, todayStart } from "./telemetry-history";
export type { Reading } from "./telemetry-reading";

export function useTelemetry() {
  const [reading, setReading] = useState<Reading | null>(null);
  const [history, setHistory] = useState<Reading[]>([]);
  const [liveHistory, setLiveHistory] = useState<Reading[]>([]);
  const [connected, setConnected] = useState(false);
  const [error, setError] = useState<string | null>(null);
  useEffect(() => {
    let stopped = false;
    let realtimeConnected = false;
    let lastTimestamp = 0;
    const updateConnection = () => setConnected(realtimeConnected && Date.now() - lastTimestamp >= -10000 && Date.now() - lastTimestamp < 20000);
    function receive(row: Record<string, unknown>) {
      if (stopped) return;
      const next = parseSupabaseReading(row);
      if (!next || Date.parse(next.timestamp) < lastTimestamp) return;
      lastTimestamp = Date.parse(next.timestamp);
      setReading(next);
      setLiveHistory(previous => previous.at(-1)?.timestamp === next.timestamp ? previous : [...previous.slice(-29), next]);
      setHistory(previous => mergeHistory([...previous, next], todayStart()));
      updateConnection();
    }
    async function load() {
      try {
        const latest = await supabase.from("device_telemetry").select("*").eq("device_id", "esp32-01").maybeSingle();
        if (latest.error) throw latest.error;
        if (latest.data) receive(latest.data);
        const start = todayStart();
        const points: Reading[] = [];
        for (let offset = 0; offset < 1500; offset += 500) {
          const result = await supabase.from("sensor_readings").select("*").eq("device_id", "esp32-01").gte("recorded_at", new Date(start).toISOString()).lt("recorded_at", new Date(start + 86400000).toISOString()).order("recorded_at").range(offset, offset + 499);
          if (result.error) throw result.error;
          for (const row of result.data) {
            const point = parseSupabaseReading(row);
            if (point) points.push(point);
          }
          if (stopped) return;
          if (result.data.length < 500) break;
        }
        if (!stopped) {
          setHistory(previous => mergeHistory([...points, ...previous], start));
          setError(null);
        }
      } catch {
        if (!stopped) setError("Riwayat Supabase belum dapat dimuat. Periksa koneksi dan konfigurasi database.");
      }
    }
    const channel = supabase.channel("aksara-sensors")
      .on("postgres_changes", { event: "*", schema: "public", table: "device_telemetry", filter: "device_id=eq.esp32-01" }, payload => receive(payload.new))
      .subscribe(status => {
        if (stopped) return;
        realtimeConnected = status === "SUBSCRIBED";
        updateConnection();
        if (realtimeConnected) void load();
      });
    const timer = window.setInterval(updateConnection, 1000);
    return () => { stopped = true; clearInterval(timer); void supabase.removeChannel(channel); };
  }, []);
  return { reading, history, liveHistory, connected, error, simulated: false };
}
