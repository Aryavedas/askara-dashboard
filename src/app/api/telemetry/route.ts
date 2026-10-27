// Configure the existing ESP32/backend HTTP source without exposing it to the browser.
export async function GET() {
  const source = process.env.TELEMETRY_SOURCE_URL;
  if (!source) return Response.json({ error: "Sumber ESP32 belum dikonfigurasi" }, { status: 503 });
  try {
    const response = await fetch(source, { cache: "no-store", signal: AbortSignal.timeout(1500) });
    if (!response.ok) throw new Error("Source unavailable");
    const data = await response.json();
    if (![data.ph, data.tds, data.temperature].every((value) => typeof value === "number" && Number.isFinite(value)) || typeof data.waterFull !== "boolean" || typeof data.timestamp !== "string" || !Number.isFinite(Date.parse(data.timestamp))) {
      return Response.json({ error: "Format telemetri tidak valid" }, { status: 502 });
    }
    return Response.json({ ph: data.ph, tds: data.tds, temperature: data.temperature, waterFull: data.waterFull, timestamp: data.timestamp });
  } catch {
    return Response.json({ error: "ESP32 tidak dapat dihubungi" }, { status: 502 });
  }
}
