import { createClient } from "@supabase/supabase-js";
import { authorizeControl } from "@/lib/mqtt-command";
import { imageType, MAX_IMAGE_BYTES } from "@/lib/plant-image";

export async function POST(request: Request) {
  if (!authorizeControl(request.headers.get("authorization"), process.env.MQTT_CONTROL_PASSWORD)) return Response.json({ error: "Kode operator tidak sesuai." }, { status: 401 });
  if (request.headers.get("origin") !== new URL(request.url).origin) return Response.json({ error: "Origin tidak diizinkan." }, { status: 403 });
  const url = process.env.SUPABASE_URL, secret = process.env.SUPABASE_SECRET_KEY;
  if (!url || !secret) return Response.json({ error: "Penyimpanan gambar belum dikonfigurasi." }, { status: 503 });
  const reader = request.body?.getReader();
  if (!reader) return Response.json({ error: "Gambar kosong." }, { status: 400 });
  try {
    const chunks: Uint8Array[] = [];
    let size = 0;
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      size += value.byteLength;
      if (size > MAX_IMAGE_BYTES) { await reader.cancel(); return Response.json({ error: "Gambar terlalu besar (maksimum 1 MB)." }, { status: 413 }); }
      chunks.push(value);
    }
    const body = Buffer.concat(chunks);
    const type = imageType(body);
    if (!type) return Response.json({ error: "Gunakan gambar JPG, PNG, atau WebP." }, { status: 400 });
    const client = createClient(url, secret, { auth: { persistSession: false, autoRefreshToken: false }, global: { fetch: (input, init) => fetch(input, { ...init, signal: AbortSignal.timeout(8000) }) } });
    const bucket = "plant-images";
    const { data: existing, error: lookupError } = await client.storage.getBucket(bucket);
    if (!existing) {
      if (lookupError && !["400", "404"].includes(String(lookupError.status))) throw lookupError;
      const { error } = await client.storage.createBucket(bucket, { public: true, fileSizeLimit: MAX_IMAGE_BYTES, allowedMimeTypes: ["image/jpeg", "image/png", "image/webp"] });
      if (error && String(error.statusCode) !== "409") throw error;
    } else if (!existing.public) return Response.json({ error: "Bucket plant-images harus bersifat publik agar foto tampil di semua perangkat." }, { status: 503 });
    // shortcut: foto lama tetap tersimpan; tambahkan pembersihan jika penggantian foto sering.
    const path = `${crypto.randomUUID()}.${type === "image/jpeg" ? "jpg" : type.split("/")[1]}`;
    const { error } = await client.storage.from(bucket).upload(path, body, { contentType: type, upsert: false, cacheControl: "31536000" });
    if (error) throw error;
    return Response.json({ url: client.storage.from(bucket).getPublicUrl(path).data.publicUrl });
  } catch { return Response.json({ error: "Gambar belum tersimpan. Periksa konfigurasi Supabase Storage, lalu coba lagi." }, { status: 502 }); }
  finally { reader.releaseLock(); }
}
