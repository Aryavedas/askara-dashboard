import type { MqttClient } from "mqtt";
import { MQTT_ROOT, parseDeviceState } from "./mqtt-protocol.ts";

export type ControlAck = { id: string; status: "running" | "completed" | "rejected"; reason: string; timestamp: number };

// Subscribe before publishing so the HTTP caller can receive confirmation even
// while its mobile WebSocket is reconnecting. Never resend actuator commands.
export async function deliverControl(client: MqttClient, command: { id: string }, timeoutMs = 10000, reader: MqttClient = client): Promise<ControlAck | null> {
  return new Promise((resolve, reject) => {
    let published = false;
    let settled = false;
    const finish = (error?: Error, ack: ControlAck | null = null) => {
      if (settled) return;
      settled = true;
      clearTimeout(timer);
      reader.off("message", message);
      client.off("error", failure);
      client.off("close", closed);
      if (reader !== client) { reader.off("error", failure); reader.off("close", closed); }
      if (error) reject(error); else resolve(ack);
    };
    const failure = (error: Error) => finish(error);
    const closed = () => finish(new Error("Koneksi konfirmasi terputus"));
    const message = (topic: string, body: Buffer, packet: { retain?: boolean }) => {
      if (!published || topic !== `${MQTT_ROOT}/ack` || packet.retain || body.length > 8192) return;
      try {
        const ack = JSON.parse(body.toString());
        if (ack.id === command.id && ["running", "completed", "rejected"].includes(ack.status) && typeof ack.timestamp === "number" && Number.isFinite(ack.timestamp)) {
          finish(undefined, { id: ack.id, status: ack.status, reason: typeof ack.reason === "string" ? ack.reason : "", timestamp: ack.timestamp });
        }
      } catch { /* Ignore unrelated or malformed responses. */ }
    };
    const timer = setTimeout(() => finish(published ? undefined : new Error("Broker belum menerima perintah")), timeoutMs);
    reader.on("message", message);
    client.on("error", failure);
    client.on("close", closed);
    if (reader !== client) { reader.on("error", failure); reader.on("close", closed); }
    reader.subscribe(`${MQTT_ROOT}/ack`, { qos: 1 }, (error, grants) => {
      if (settled) return;
      if (error || !grants?.length || grants.some(grant => grant.qos === 128)) { finish(error ?? new Error("Konfirmasi MQTT ditolak")); return; }
      published = true;
      client.publish(`${MQTT_ROOT}/command`, JSON.stringify(command), { qos: 1, retain: false }, error => {
        if (error) finish(error);
      });
    });
  });
}

// Use the retained full snapshot. The ESP32 checks revision again before saving.
export function checkDeleteRequest(reader: MqttClient, deletion: import("./plant-settings").ProfileDelete, timeoutMs = 2500) {
  return new Promise<string | null>(resolve => {
    const topic = MQTT_ROOT + "/state";
    const unavailable = "Daftar tanaman belum terkonfirmasi. Coba lagi setelah ESP32 terhubung.";
    function finish(error: string | null) {
      clearTimeout(timer);
      reader.off("message", receive);
      resolve(error);
    }
    function receive(name: string, body: Buffer) {
      if (name !== topic || body.length > 16384) return;
      try {
        const state = parseDeviceState(JSON.parse(body.toString()));
        const plants = state?.plants;
        if (!plants || Math.abs(Date.now() - state.timestamp) > 90000) return;
        if (deletion.ids.includes(plants.activeId)) return finish("Tanaman sedang digunakan. Aktifkan tanaman lain dahulu.");
        if (plants.revision !== deletion.revision || deletion.ids.some(id => !plants.profiles.some(p => p.id === id)))
          return finish("Daftar tanaman berubah. Pilih ulang tanaman.");
        finish(null);
      } catch { /* Wait for a valid snapshot. */ }
    }
    const timer = setTimeout(() => finish(unavailable), timeoutMs);
    reader.on("message", receive);
    reader.subscribe(topic, { qos: 1 }, (error, grants) => {
      if (error || !grants?.length || grants[0].qos === 128) finish(unavailable);
    });
  });
}
