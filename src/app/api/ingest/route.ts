import { timingSafeEqual } from "node:crypto";
import { validateTelemetry } from "@/lib/telemetry-payload";

export async function POST(request: Request) {
  const token = process.env.DEVICE_INGEST_TOKEN;
  const secret = process.env.SUPABASE_SECRET_KEY;
  const url = process.env.SUPABASE_URL;
  if (!token || !secret || !url) return Response.json({ error: "Konfigurasi perangkat belum lengkap" }, { status: 503 });
  const actual = Buffer.from(request.headers.get("authorization") ?? "");
  const expected = Buffer.from(`Bearer ${token}`);
  if (actual.length !== expected.length || !timingSafeEqual(actual, expected)) return Response.json({ error: "Unauthorized" }, { status: 401 });
  const reader = request.body?.getReader();
  if (!reader) return Response.json({ error: "Data kosong" }, { status: 400 });
  let body = "";
  let size = 0;
  const decoder = new TextDecoder();
  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      size += value.byteLength;
      if (size > 2048) {
        await reader.cancel();
        return Response.json({ error: "Data terlalu besar" }, { status: 413 });
      }
      body += decoder.decode(value, { stream: true });
    }
    body += decoder.decode();
    const data = validateTelemetry(JSON.parse(body), Date.now(), 86400000);
    if (!data) return Response.json({ error: "Data sensor tidak valid atau kedaluwarsa" }, { status: 400 });
    // Delayed device retries fill their original minute without replacing the latest snapshot.
    const delayed = Date.now() - Date.parse(data.recorded_at) > 60000;
    const table = delayed ? "sensor_readings?on_conflict=device_id,minute" : "device_telemetry?on_conflict=device_id";
    const row = delayed ? { ...data, minute: new Date(Math.floor(Date.parse(data.recorded_at) / 60000) * 60000).toISOString() } : data;
    const response = await fetch(`${url}/rest/v1/${table}`, {
      method: "POST",
      headers: { apikey: secret, ...(secret.startsWith("eyJ") ? { Authorization: `Bearer ${secret}` } : {}), "Content-Type": "application/json", Prefer: `resolution=${delayed ? "ignore" : "merge"}-duplicates,return=minimal` },
      body: JSON.stringify(row), cache: "no-store", signal: AbortSignal.timeout(5000),
    });
    if (!response.ok) return Response.json({ error: "Penyimpanan sensor gagal" }, { status: 502 });
    return Response.json({ ok: true });
  } catch (error) {
    return Response.json({ error: error instanceof SyntaxError ? "JSON tidak valid" : "Pengiriman gagal" }, { status: error instanceof SyntaxError ? 400 : 502 });
  } finally {
    reader.releaseLock();
  }
}
