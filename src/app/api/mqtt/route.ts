export async function GET() {
  const url = process.env.MQTT_WSS_URL;
  const username = process.env.MQTT_READ_USERNAME;
  const password = process.env.MQTT_READ_PASSWORD;
  if (!url?.startsWith("wss://") || !username || !password) return Response.json({ error: "Broker MQTT belum dikonfigurasi." }, { status: 503 });
  // Akun ini sengaja untuk browser: ACL broker wajib melarang seluruh publish.
  return Response.json({ url, username, password }, { headers: { "Cache-Control": "no-store" } });
}
