import packet from "npm:mqtt-packet@9.0.2";
import { Buffer } from "node:buffer";
import { validateTelemetry } from "../../../src/lib/telemetry-payload.ts";

const topic = "aksara/esp32-01/telemetry";
const env = (key: string) => Deno.env.get(key)!;

async function rpc(name: string, body: object) {
  const key = env("SUPABASE_SERVICE_ROLE_KEY");
  const response = await fetch(env("SUPABASE_URL") + "/rest/v1/rpc/" + name, {
    method: "POST",
    headers: { apikey: key, Authorization: "Bearer " + key, "Content-Type": "application/json" },
    body: JSON.stringify(body),
    signal: AbortSignal.timeout(6000),
  });
  if (!response.ok) throw new Error(name + " HTTP " + response.status);
  return response.json();
}

function readSensor() {
  return new Promise<ReturnType<typeof validateTelemetry>>((resolve, reject) => {
    const ws = new WebSocket(env("MQTT_WSS_URL"), "mqtt");
    const parser = packet.parser();
    ws.binaryType = "arraybuffer";
    const timeout = setTimeout(() => finish(null), 16000);
    function finish(value: ReturnType<typeof validateTelemetry>, error?: string) {
      clearTimeout(timeout);
      ws.onclose =
        ws.onerror =
        ws.onmessage =
        ws.onopen =
          null;
      ws.close();
      if (error) reject(new Error(error));
      else resolve(value);
    }
    ws.onerror = ws.onclose = () => finish(null, "broker disconnected");
    ws.onopen = () =>
      ws.send(packet.generate({
        cmd: "connect",
        protocolId: "MQTT",
        protocolVersion: 4,
        clean: true,
        keepalive: 30,
        clientId: "archive-" + crypto.randomUUID().slice(0, 12),
        username: env("MQTT_READ_USERNAME"),
        password: Buffer.from(env("MQTT_READ_PASSWORD")),
      }));
    parser.on("error", () => finish(null, "invalid MQTT packet"));
    parser.on("packet", (msg) => {
      if (msg.cmd === "connack") {
        if (msg.returnCode !== 0) return finish(null, "broker auth");
        ws.send(packet.generate({ cmd: "subscribe", messageId: 1, subscriptions: [{ topic, qos: 0 }] }));
      }
      if (msg.cmd === "suback" && msg.granted[0] === 128) return finish(null, "topic denied");
      if (msg.cmd !== "publish" || msg.topic !== topic || msg.payload.length > 8192) return;
      try {
        const sample = JSON.parse(msg.payload.toString());
        if (sample.calibration?.active) return;
        const now = Date.now();
        const row = validateTelemetry(sample, now, 60000);
        if (!row || Math.floor(sample.timestamp / 60000) !== Math.floor(now / 60000)) return;
        if (row.ph != null || row.tds != null || row.temperature != null) finish(row);
      } catch { /* Wait for the next well-formed packet. */ }
    });
    ws.onmessage = (event) => parser.parse(Buffer.from(event.data));
  });
}

Deno.serve(async (request) => {
  if (request.method !== "POST") return new Response(null, { status: 405 });
  const token = request.headers.get("x-archive-token");
  try {
    if (!token || token.length !== 64 || !(await rpc("check_archive_token", { candidate: token }))) {
      return new Response(null, { status: 401 });
    }
    const reading = await readSensor();
    if (!reading) return Response.json({ status: "no fresh reading" }, { status: 202 });
    const updated = await rpc("save_mqtt_reading", { reading });
    return Response.json({ updated, recorded_at: reading.recorded_at });
  } catch (error) {
    console.error(error instanceof Error ? error.message : "archive failed");
    return Response.json({ error: "archive failed" }, { status: 502 });
  }
});
