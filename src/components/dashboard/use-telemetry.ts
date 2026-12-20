"use client";
import { useEffect, useRef, useState } from "react";
import type { MqttClient } from "mqtt";
import { supabase } from "./supabase";
import { parseReading, parseSupabaseReading, type Reading } from "./telemetry-reading";
import { mergeHistory, todayStart } from "./telemetry-history";
import { MQTT_ROOT, parseDeviceState, type DeviceState, type Output, type CommandSettings } from "@/lib/mqtt-protocol";
import type { PlantState } from "@/lib/plant-settings";
export type { Reading } from "./telemetry-reading";

export function useTelemetry() {
  const [reading, setReading] = useState<Reading | null>(null);
  const [history, setHistory] = useState<Reading[]>([]);
  const [liveHistory, setLiveHistory] = useState<Reading[]>([]);
  const [connected, setConnected] = useState(false);
  const [controlsConnected, setControlsConnected] = useState(false);
  const [deviceState, setDeviceState] = useState<DeviceState | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [pendingOutput, setPendingOutput] = useState<string | null>(null);
  const [controlMessage, setControlMessage] = useState("");
  const [controlFailed, setControlFailed] = useState(false);
  const pending = useRef<{ id: string; sentAt: number } | null>(null);
  const pendingOutputRef = useRef<Output | null>(null);
  const online = useRef(false);
  const sending = useRef(false);

  useEffect(() => {
    let stopped = false;
    let client: MqttClient | undefined;
    let mqttConnected = false;
    let lastTimestamp = 0;
    let lastTelemetryReceivedAt = 0;
    let stateTimestamp = 0;
    let stateReceivedAt = 0;
    let latestPlants: PlantState | undefined;
    function updateConnection() {
      const fresh = mqttConnected && Date.now() - lastTelemetryReceivedAt < 20000;
      online.current = mqttConnected && Date.now() - stateReceivedAt < 20000;
      setConnected(fresh);
      setControlsConnected(online.current);
      if (pending.current && Date.now() - pending.current.sentAt > (pendingOutputRef.current === "wifi-config" ? 90000 : pendingOutputRef.current?.startsWith("cal-") || pendingOutputRef.current?.startsWith("mode-") || pendingOutputRef.current === "profile-set" ? 12000 : 4000)) {
        pending.current = null;
        sending.current = false;
        setPendingOutput(null);
        setControlMessage("Belum ada konfirmasi ESP32. Periksa kondisi perangkat sebelum mengulang.");
        setControlFailed(true);
      }
    }
    async function loadHistory() {
      try {
        const start = todayStart();
        const points: Reading[] = [];
        for (let offset = 0; offset < 1500; offset += 500) {
          const result = await supabase.from("sensor_readings").select("*").eq("device_id", "esp32-01").gte("recorded_at", new Date(start).toISOString()).lt("recorded_at", new Date(start + 86400000).toISOString()).order("recorded_at").range(offset, offset + 499);
          if (result.error) throw result.error;
          for (const row of result.data) { const point = parseSupabaseReading(row); if (point) points.push(point); }
          if (stopped) return;
          if (result.data.length < 500) break;
        }
        if (!stopped) setHistory(previous => mergeHistory([...points, ...previous], start));
      } catch { if (!stopped) setError("Riwayat belum dapat dimuat; data langsung tetap memakai MQTT."); }
    }
    async function connect() {
      try {
        const response = await fetch("/api/mqtt", { cache: "no-store" });
        const config = await response.json();
        if (!response.ok) throw new Error(config.error);
        const { default: mqtt } = await import("mqtt");
        if (stopped) return;
        client = mqtt.connect(config.url, { username: config.username, password: config.password, clientId: `aksara-web-${crypto.randomUUID()}`, clean: true, reconnectPeriod: 3000, connectTimeout: 8000, queueQoSZero: false });
        client.on("connect", () => {
          client!.subscribe([`${MQTT_ROOT}/telemetry`, `${MQTT_ROOT}/state`, `${MQTT_ROOT}/ack`, `${MQTT_ROOT}/availability`], { qos: 1 }, (err, granted) => {
            if (stopped) return;
            mqttConnected = !err && Boolean(granted?.every(item => item.qos !== 128));
            if (!mqttConnected) setError("Broker menolak langganan. Periksa izin akun baca MQTT.");
            else setError(null);
            updateConnection();
          });
        });
        client.on("message", (topic, payload, packet) => {
          if (stopped || payload.length > 8192) return;
          try {
            if (topic.endsWith("/availability")) {
              if (payload.toString() === "offline") { lastTelemetryReceivedAt = 0; stateReceivedAt = 0; updateConnection(); }
              return;
            }
            const data = JSON.parse(payload.toString());
            if (topic.endsWith("/telemetry")) {
              const next = parseReading(data);
              if (!next) return;
              const timestamp = Date.parse(next.timestamp);
              if (timestamp < lastTimestamp) return;
              lastTimestamp = timestamp;
              if (!packet.retain) lastTelemetryReceivedAt = Date.now();
              setReading(next);
              if (!next.calibration?.active) {
                setLiveHistory(previous => previous.at(-1)?.timestamp === next.timestamp ? previous : [...previous.slice(-29), next]);
                setHistory(previous => mergeHistory([...previous, next], todayStart()));
              }
            } else if (topic.endsWith("/state")) {
              const state = parseDeviceState(data, latestPlants);
              if (state && state.timestamp >= stateTimestamp) {
                latestPlants = state.plants;
                stateTimestamp = state.timestamp;
                if (!packet.retain) stateReceivedAt = Date.now();
                setDeviceState(state);
              }
            } else if (topic.endsWith("/ack") && !packet.retain && typeof data.timestamp === "number" && Number.isFinite(data.timestamp) && pending.current?.id === data.id) {
              if (data.status === "completed" || data.status === "rejected") {
                pending.current = null;
                sending.current = false;
                setPendingOutput(null);
                setControlFailed(data.status === "rejected");
                setControlMessage(data.status === "completed" ? (typeof data.reason === "string" && data.reason ? data.reason : "Selesai · dikonfirmasi ESP32.") : `Ditolak ESP32: ${typeof data.reason === "string" ? data.reason : "periksa perangkat"}`);
              } else if (data.status === "running") {
                setControlMessage(pendingOutputRef.current === "wifi-config" ? (typeof data.reason === "string" && data.reason ? data.reason : "Mencoba jaringan Wi-Fi baru…") : pendingOutputRef.current?.startsWith("cal-") ? "Memeriksa pembacaan di ESP32…" : "Relay aktif · dikonfirmasi ESP32.");
                if (pendingOutputRef.current && ["a", "b", "ab", "up", "down", "valve-out"].includes(pendingOutputRef.current)) {
                  pending.current = null; sending.current = false; setPendingOutput(null);
                }
              }
            }
            updateConnection();
          } catch { /* Abaikan paket yang tidak sesuai protokol. */ }
        });
        const disconnected = () => { if (!stopped) { mqttConnected = false; online.current = false; setConnected(false); setControlsConnected(false); } };
        client.on("offline", disconnected);
        client.on("close", disconnected);
        client.on("error", () => { if (!stopped) setError("Koneksi MQTT terputus; mencoba menyambung kembali."); });
      } catch (cause) { if (!stopped) setError(cause instanceof Error ? cause.message : "MQTT belum tersedia."); }
    }
    void loadHistory();
    void connect();
    const timer = window.setInterval(updateConnection, 1000);
    return () => { stopped = true; online.current = false; clearInterval(timer); client?.end(true); };
  }, []);

  async function sendCommand(output: Output, code: string, settings?: CommandSettings) {
    if (!online.current || (sending.current && output !== "stop")) return;
    if (!code) { setControlFailed(true); setControlMessage("Masukkan kode akses kontrol dahulu."); return; }
    const id = crypto.randomUUID().replaceAll("-", "");
    pending.current = { id, sentAt: Date.now() };
    sending.current = true;
    pendingOutputRef.current = output;
    setPendingOutput(output);
    setControlFailed(false);
    setControlMessage("Mengirim · menunggu konfirmasi ESP32…");
    try {
      const response = await fetch("/api/control", { method: "POST", headers: { "Content-Type": "application/json", Authorization: `Bearer ${code}` }, body: JSON.stringify({ id, output, ...(settings ? { settings } : {}) }), signal: AbortSignal.timeout(10000) });
      const result = await response.json();
      if (!response.ok && pending.current?.id === id) {
        setControlFailed(true);
        if (response.status !== 502) {
          pending.current = null;
          sending.current = false;
          setPendingOutput(null);
        }
        setControlMessage(result.error ?? "Perintah belum diterima.");
      }
    } catch (cause) {
      if (pending.current?.id !== id) return;
      setControlFailed(true);
      // Paket mungkin sudah dikirim sebelum HTTP terputus; tunggu ACK/timeout, jangan otomatis kirim ulang.
      setControlMessage(cause instanceof Error ? cause.message : "Konfirmasi belum diterima.");
    }
  }
  return { reading, history, liveHistory, connected, controlsConnected, error, simulated: false, deviceState, pendingOutput, controlMessage, controlFailed, sendCommand };
}
