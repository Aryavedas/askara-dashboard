"use client";
import { useEffect, useRef, useState } from "react";
import type { MqttClient } from "mqtt";
import { supabase } from "./supabase";
import { parseReading, parseSupabaseReading, type Reading } from "./telemetry-reading";
import { mergeHistory, todayStart } from "./telemetry-history";
import { MQTT_ROOT, parseDeviceState, type DeviceState, type Output, type CommandSettings } from "@/lib/mqtt-protocol";
import type { PlantState } from "@/lib/plant-settings";
import { connectionReady, isFresh, receivedAt } from "./connection-freshness";
import type { ControlAck } from "@/lib/control-delivery";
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
  const lastAckAt = useRef(0);
  const confirmConnection = useRef<() => void>(() => {});

  function acknowledge(data: ControlAck) {
    if (pending.current?.id !== data.id) return;
    lastAckAt.current = Date.now();
    confirmConnection.current();
    if (data.status === "completed" || data.status === "rejected") {
      pending.current = null;
      sending.current = false;
      setPendingOutput(null);
      setControlFailed(data.status === "rejected");
      setControlMessage(data.status === "rejected" ? `Ditolak ESP32: ${data.reason || "periksa perangkat"}` : data.reason || "Selesai · dikonfirmasi ESP32.");
    } else if (data.status === "running") {
      setControlMessage(data.reason || (pendingOutputRef.current?.startsWith("cal-") ? "Memeriksa pembacaan di ESP32…" : "Dikonfirmasi ESP32."));
      if (pendingOutputRef.current && ["a", "b", "ab", "up", "down", "valve-out"].includes(pendingOutputRef.current)) {
        pending.current = null; sending.current = false; setPendingOutput(null);
      }
    }
  }
  const acknowledgeRef = useRef(acknowledge);
  useEffect(() => { acknowledgeRef.current = acknowledge; });

  useEffect(() => {
    let stopped = false;
    let client: MqttClient | undefined;
    let mqttConnected = false;
    let disconnectedAt = 0;
    let connecting = false;
    let nextAttemptAt = 0;
    let lastBrokerPacketAt = 0;
    let deviceAvailable: boolean | null = null;
    let lastTimestamp = 0;
    let lastTelemetryReceivedAt = 0;
    let stateTimestamp = 0;
    let stateReceivedAt = 0;
    let latestPlants: PlantState | undefined;
    function updateConnection() {
      online.current = connectionReady({ mqttConnected, disconnectedAt, deviceAvailable, telemetryAt: lastTelemetryReceivedAt, stateAt: stateReceivedAt, ackAt: lastAckAt.current });
      setConnected(online.current);
      setControlsConnected(online.current);
      if (pending.current && Date.now() - pending.current.sentAt > (pendingOutputRef.current === "wifi-config" ? 90000 : 20000)) {
        pending.current = null;
        sending.current = false;
        setPendingOutput(null);
        setControlMessage("Belum ada konfirmasi ESP32. Periksa kondisi perangkat sebelum mengulang.");
        setControlFailed(true);
      }
    }
    confirmConnection.current = () => {
      if (stopped) return;
      deviceAvailable = true;
      updateConnection();
    };
    let historyLoading = false;
    let historyAttemptedAt = 0;
    async function loadHistory() {
      if (stopped || historyLoading || Date.now() - historyAttemptedAt < 60000) return;
      historyLoading = true;
      historyAttemptedAt = Date.now();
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
      finally { historyLoading = false; }
    }
    async function connect() {
      if (stopped || connecting || client || Date.now() < nextAttemptAt) return;
      connecting = true;
      nextAttemptAt = Date.now() + 5000;
      try {
        const response = await fetch("/api/mqtt", { cache: "no-store", signal: AbortSignal.timeout(8000) });
        const config = await response.json();
        if (!response.ok) throw new Error(config.error);
        const { default: mqtt } = await import("mqtt");
        if (stopped) return;
        nextAttemptAt = Date.now() + 12000;
        client = mqtt.connect(config.url, { username: config.username, password: config.password, clientId: `aksara-web-${crypto.randomUUID()}`, clean: true, keepalive: 10, reconnectPeriod: 3000, connectTimeout: 8000, queueQoSZero: false });
        client.on("connect", () => {
          lastBrokerPacketAt = Date.now();
          client!.subscribe([`${MQTT_ROOT}/telemetry`, `${MQTT_ROOT}/state`, `${MQTT_ROOT}/ack`, `${MQTT_ROOT}/availability`], { qos: 1 }, (err, granted) => {
            if (stopped) return;
            mqttConnected = !err && Boolean(granted?.every(item => item.qos !== 128));
            if (mqttConnected) disconnectedAt = 0;
            if (!mqttConnected) setError("Broker menolak langganan. Periksa izin akun baca MQTT.");
            else setError(null);
            updateConnection();
          });
        });
        client.on("packetreceive", () => { lastBrokerPacketAt = Date.now(); });
        client.on("message", (topic, payload, packet) => {
          if (stopped || payload.length > 8192) return;
          try {
            if (topic.endsWith("/availability")) {
              const status = payload.toString();
              if (status === "offline") { deviceAvailable = false; lastTelemetryReceivedAt = 0; stateReceivedAt = 0; }
              else if (status === "online") deviceAvailable = true;
              updateConnection();
              return;
            }
            const data = JSON.parse(payload.toString());
            if (topic.endsWith("/telemetry")) {
              const next = parseReading(data);
              if (!next) return;
              const timestamp = Date.parse(next.timestamp);
              if (timestamp < lastTimestamp) return;
              lastTimestamp = timestamp;
              lastTelemetryReceivedAt = receivedAt(timestamp, Boolean(packet.retain));
              if (!packet.retain) deviceAvailable = true;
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
                stateReceivedAt = receivedAt(state.timestamp, Boolean(packet.retain));
                if (!packet.retain) deviceAvailable = true;
                setDeviceState(state);
              }
            } else if (topic.endsWith("/ack") && !packet.retain && typeof data.timestamp === "number" && Number.isFinite(data.timestamp) && pending.current?.id === data.id) {
              acknowledgeRef.current({ ...data, reason: typeof data.reason === "string" ? data.reason : "" });
            }
            updateConnection();
          } catch { /* Abaikan paket yang tidak sesuai protokol. */ }
        });
        const disconnected = () => {
          if (stopped) return;
          if (mqttConnected && !disconnectedAt) disconnectedAt = Date.now();
          mqttConnected = false;
          updateConnection();
        };
        client.on("offline", disconnected);
        client.on("close", disconnected);
        client.on("error", () => { if (!stopped) setError("Koneksi MQTT terputus; mencoba menyambung kembali."); });
      } catch (cause) { if (!stopped) setError(cause instanceof Error ? cause.message : "MQTT belum tersedia."); }
      finally { connecting = false; }
    }
    function resume() {
      if (stopped || document.visibilityState === "hidden") return;
      updateConnection();
      // Reconcile archive samples missed while this browser was suspended or offline.
      void loadHistory();
      // A suspended mobile socket can still claim connected. Replace it when
      // broker traffic has stopped, without replaying any control commands.
      if (client && (!client.connected || !isFresh(lastBrokerPacketAt)) && Date.now() >= nextAttemptAt) {
        const previous = client;
        client = undefined;
        previous.removeAllListeners();
        previous.on("error", () => {});
        previous.end(true);
        if (mqttConnected && !disconnectedAt) disconnectedAt = Date.now();
        mqttConnected = false;
        updateConnection();
      }
      void connect();
    }
    void loadHistory();
    void connect();
    const timer = window.setInterval(() => { updateConnection(); resume(); }, 1000);
    document.addEventListener("visibilitychange", resume);
    window.addEventListener("pageshow", resume);
    window.addEventListener("online", resume);
    return () => {
      stopped = true; online.current = false; clearInterval(timer);
      confirmConnection.current = () => {};
      document.removeEventListener("visibilitychange", resume);
      window.removeEventListener("pageshow", resume);
      window.removeEventListener("online", resume);
      client?.end(true);
    };
  }, []);

  async function sendCommand(output: Output, code: string, settings?: CommandSettings) {
    if ((!online.current && output !== "stop") || (sending.current && output !== "stop")) return;
    if (!code) { setControlFailed(true); setControlMessage("Masukkan kode akses kontrol dahulu."); return; }
    const id = crypto.randomUUID().replaceAll("-", "");
    pending.current = { id, sentAt: Date.now() };
    sending.current = true;
    pendingOutputRef.current = output;
    setPendingOutput(output);
    setControlFailed(false);
    setControlMessage("Mengirim · menunggu konfirmasi ESP32…");
    try {
      const response = await fetch("/api/control", { method: "POST", headers: { "Content-Type": "application/json", Authorization: `Bearer ${code}` }, body: JSON.stringify({ id, output, ...(settings ? { settings } : {}) }), signal: AbortSignal.timeout(18000) });
      const result = await response.json();
      if (response.ok && result.ack?.id === id && ["running", "completed", "rejected"].includes(result.ack.status) && typeof result.ack.timestamp === "number" && Number.isFinite(result.ack.timestamp)) {
        acknowledgeRef.current({ ...result.ack, reason: typeof result.ack.reason === "string" ? result.ack.reason : "" });
      }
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
