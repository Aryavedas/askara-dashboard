import { connectAsync } from "mqtt";
import { authorizeControl, signCommand } from "@/lib/mqtt-command";
import { MQTT_ROOT } from "@/lib/mqtt-protocol";

export async function POST(request: Request) {
  const password = process.env.MQTT_CONTROL_PASSWORD;
  const secret = process.env.DEVICE_INGEST_TOKEN;
  const url = process.env.MQTT_TLS_URL;
  const username = process.env.MQTT_WRITE_USERNAME;
  const brokerPassword = process.env.MQTT_WRITE_PASSWORD;
  if (!password || password.length < 24) return Response.json({ error: "MQTT_CONTROL_PASSWORD harus berisi minimal 24 karakter. Periksa konfigurasi server." }, { status: 503 });
  if (!secret || !url?.startsWith("mqtts://") || !username || !brokerPassword) return Response.json({ error: "Kontrol MQTT belum dikonfigurasi." }, { status: 503 });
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
      if (size > 1024) { await reader.cancel(); return Response.json({ error: "Perintah terlalu besar." }, { status: 413 }); }
      body += decoder.decode(value, { stream: true });
    }
    body += decoder.decode();
    const command = signCommand(JSON.parse(body), secret);
    if (!command) return Response.json({ error: "Perintah tidak valid." }, { status: 400 });
    const client = await connectAsync(url, { username, password: brokerPassword, clean: true, reconnectPeriod: 0, connectTimeout: 4000, protocolVersion: 4 });
    let timeout: ReturnType<typeof setTimeout> | undefined;
    try {
      await Promise.race([
        client.publishAsync(`${MQTT_ROOT}/command`, JSON.stringify(command), { qos: 1, retain: false }),
        new Promise((_, reject) => { timeout = setTimeout(() => reject(new Error("Timeout")), 4000); }),
      ]);
    } finally { clearTimeout(timeout); client.end(true); }
    return Response.json({ id: command.id, status: "sent" });
  } catch (error) {
    return Response.json({ error: error instanceof SyntaxError ? "JSON tidak valid." : "Broker belum menerima perintah; keadaan relay belum dikonfirmasi." }, { status: error instanceof SyntaxError ? 400 : 502 });
  } finally { reader.releaseLock(); }
}
