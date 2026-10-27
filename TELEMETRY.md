# Telemetri ESP32

Dashboard memeriksa `/api/telemetry` setiap 2 detik tanpa reload.
Atur `TELEMETRY_SOURCE_URL` pada `.env.local` ke endpoint HTTP backend/ESP32 yang dapat dijangkau server Next.js. Restart Next.js setelah perubahan konfigurasi.

Respons sumber harus berupa JSON:

```json
{
  "ph": 6.12,
  "tds": 822,
  "temperature": 25.8,
  "waterFull": true,
  "timestamp": "2026-10-27T06:00:00.000Z"
}
```

`timestamp` adalah waktu pengukuran ISO 8601 dengan zona waktu. Data berusia lebih dari 15 detik ditandai terputus. Data terakhir dipertahankan ketika koneksi gagal. Riwayat berisi maksimal 30 pembacaan unik selama halaman terbuka, tidak disimpan permanen. Data awal tidak direkayasa.

Rentang pada tab Data adalah acuan awal, perlu disesuaikan untuk tanaman dan kalibrasi TDS. Status relay belum tersedia dari sumber ini; ilustrasi relay tidak mengklaim pompa menyala.
