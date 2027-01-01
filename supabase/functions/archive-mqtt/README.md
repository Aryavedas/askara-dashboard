# Arsip MQTT Demadaya

Supabase Cron memanggil fungsi sekali per menit. Fungsi berlangganan sebentar dengan akun baca,
mengambil satu sampel valid pada menit berjalan, lalu menutup koneksi. Waktu berasal dari ESP32.
Saat kalibrasi aktif atau tidak ada sampel valid dalam 16 detik, menit itu bisa kosong.
Tidak ada interpolasi atau pengiriman perintah. Jalur HTTPS ESP32 tetap tersedia.
Trigger archive_sensor_minute menyimpan sampel pertama per perangkat dan menit dari kedua jalur.

## Deployment

Gunakan proyek Demadaya yang terhubung. Untuk proyek lain, sesuaikan URL fungsi dalam migrasi.
Atur hanya MQTT_WSS_URL, MQTT_READ_USERNAME dan MQTT_READ_PASSWORD lewat Supabase Secrets.
Jangan unggah seluruh .env.local. Token khusus Cron dibuat otomatis di Vault saat migrasi.
Fungsi memeriksa token tersebut sebelum koneksi MQTT sehingga tidak memerlukan JWT pengguna.

Dari root repositori jalankan:

```sh
deno check --no-lock --node-modules-dir=none supabase/functions/archive-mqtt/index.ts
supabase functions deploy archive-mqtt --use-api --no-verify-jwt
supabase db push --dry-run
supabase db push
```

Periksa respons HTTP fungsi di Supabase Edge Functions dan cek waktu recorded_at terbaru di
sensor_readings. HTTP 200 berarti sampel diproses, 202 berarti belum ada sampel baru,
401 berarti token salah, dan 502 berarti gangguan broker atau database.
Untuk menjeda, nonaktifkan jadwal archive-mqtt di Supabase Cron. Data lama tetap tersimpan.
