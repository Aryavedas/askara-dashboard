import { connectAsync, type MqttClient } from "mqtt";
import { authorizeControl, signCommand } from "@/lib/mqtt-command";
import { checkDeleteRequest, deliverControl } from "@/lib/control-delivery";

export async function POST(request: Request) {
  const password = process.env.MQTT_CONTROL_PASSWORD;
  const secret = process.env.DEVICE_INGEST_TOKEN;
  const url = process.env.MQTT_TLS_URL;
  const username = process.env.MQTT_WRITE_USERNAME;
  const brokerPassword = process.env.MQTT_WRITE_PASSWORD;
  const readUsername = process.env.MQTT_READ_USERNAME;
  const readPassword = process.env.MQTT_READ_PASSWORD;
  if (!password) return Response.json({ error: "Kode akses kontrol belum dikonfigurasi." }, { status: 503 });
  if (!secret || !url?.startsWith("mqtts://") || !username || !brokerPassword || !readUsername || !readPassword) return Response.json({ error: "Kontrol MQTT belum dikonfigurasi." }, { status: 503 });
  if (!authorizeControl(request.headers.get("authorization"), password)) return Response.json({ error: "Kode akses kontrol tidak sesuai." }, { status: 401 });
  if (request.headers.get("origin") !== new URL(request.url).origin) return Response.json({ error: "Origin tidak diizinkan." }, { status: 403 });
  const reader = request.body?.getReader();
  if (!reader) return Response.json({ error: "Perintah kosong." }, { status: 400 });
  let body = "";
  try {
    let size = 0;
    const decoder = new TextDecoder();
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      size += value.byteLength;
      if (size > 2048) { await reader.cancel(); return Response.json({ error: "Perintah terlalu besar." }, { status: 413 }); }
      body += decoder.decode(value, { stream: true });
    }
    body += decoder.decode();
    const command = signCommand(JSON.parse(body), secret);
    if (!command) return Response.json({ error: "Perintah tidak valid." }, { status: 400 });
    const client = await connectAsync(url, { username, password: brokerPassword, clean: true, reconnectPeriod: 0, connectTimeout: 4000, protocolVersion: 4 });
    let ackReader: MqttClient | undefined;
    try {
      // Preserve broker ACLs: the writer only publishes, the reader only subscribes.
      ackReader = await connectAsync(url, { username: readUsername, password: readPassword, clean: true, reconnectPeriod: 0, connectTimeout: 4000, protocolVersion: 4 });
      if (command.output === "profiles-delete") {
        const error = await checkDeleteRequest(ackReader, JSON.parse(command.settings!));
        if (error) return Response.json({ error }, { status: 409 });
      }
      // Sign at dispatch time so connection setup does not consume command TTL.
      const freshCommand = signCommand(JSON.parse(body), secret);
      if (!freshCommand) return Response.json({ error: "Perintah tidak valid." }, { status: 400 });
      const ack = await deliverControl(client, freshCommand, 8000, ackReader);
      return Response.json({ id: command.id, status: "sent", ack });
    } finally { ackReader?.end(true); client.end(true); }
  } catch (error) {
    return Response.json({ error: error instanceof SyntaxError ? "JSON tidak valid." : "Broker belum menerima perintah; keadaan relay belum dikonfirmasi." }, { status: error instanceof SyntaxError ? 400 : 502 });
  } finally { reader.releaseLock(); }
}
