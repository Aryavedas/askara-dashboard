# MQTT Aksara

## Alur yang dipakai

```text
ESP32 ── MQTT/TLS, setiap 4 detik ── broker ── WSS ── dashboard
ESP32 ── HTTPS, setiap 60 detik ── /api/ingest ── Supabase (arsip)
Web ── POST /api/control ── MQTT/TLS ── broker ── ESP32
Web ◀── MQTT state + ack ◀── broker ◀── ESP32
```

Web tetap di Vercel. Browser terhubung langsung ke broker untuk data langsung; tidak ada polling atau langganan Supabase Realtime untuk live sensor. Supabase hanya dibaca sekali ketika halaman dibuka untuk riwayat hari ini (maksimal tiga permintaan, 500 baris per halaman). Beranda merangkum per 4 jam; tab Data menampilkan 30 sampel MQTT terakhir. Pergantian hari mengosongkan grafik lama saat paket baru datang; refresh memuat kembali arsip hari itu.

ESP32 mengirim arsip sendiri meskipun browser ditutup atau broker mati. Arsip menyimpan satu sampel per menit, bukan seluruh paket empat detik. HTTPS berjalan di tugas terpisah agar sampling dan relay tidak menunggu database. Jika arsip gagal, coba lagi setelah 15 detik dengan sampel terbaru. **Belum ada antrean arsip permanen saat Wi-Fi mati**: sampel selama putus koneksi tidak dijamin tersimpan. Pengiriman live memakai retained latest sample, bukan antrean semua sampel offline.

Sebelumnya dashboard juga memakai Supabase Realtime, bukan polling. Migrasi ini memisahkan beban live dari database dan mengurangi kiriman arsip dari sekitar 21.600/hari menjadi 1.440/hari pada kondisi normal.

## Broker privat

Gunakan EMQX Cloud **Serverless**, pilih wilayah terdekat yang tersedia. Buat deployment di https://cloud.emqx.com/. Salin host dari Overview. Serverless mendukung TLS port 8883 dan WSS port 8084, path `/mqtt`. Ada kuota gratis bulanan; periksa kuota dan pengaturan tagihan di akun sebelum mengaktifkan penggunaan berbayar.

Buat tiga akun di Authentication, lalu pasang Authorization berikut. **Tutup semua akses lain dengan deny `#` setelah aturan allow.** Jangan memakai akun administrator/publish-subscribe umum untuk browser.

| Akun | Publish | Subscribe |
|---|---|---|
| ESP32 | `aksara/esp32-01/telemetry`, `/state`, `/ack`, `/availability` | `aksara/esp32-01/command` |
| Browser baca | tidak ada | keempat topic keluaran ESP32 di atas |
| Backend Vercel | `aksara/esp32-01/command` | tidak ada |

Setiap `/state` dan lainnya dalam tabel memakai awalan penuh `aksara/esp32-01`. Kredensial browser memang dikirim melalui `/api/mqtt` dan dapat dilihat pengunjung: akun ini WAJIB hanya membaca. ACL perangkat juga mencegah browser memalsukan state/ack.

## Konfigurasi lokal dan Vercel

Tambahkan nilai berikut di `.env.local` dan Environment Variables Vercel, lalu deploy ulang:

```dotenv
MQTT_WSS_URL=wss://HOST:8084/mqtt
MQTT_TLS_URL=mqtts://HOST:8883
MQTT_READ_USERNAME=akun-browser
MQTT_READ_PASSWORD=password-akun-browser
MQTT_WRITE_USERNAME=akun-backend
MQTT_WRITE_PASSWORD=password-akun-backend
MQTT_CONTROL_PASSWORD=kode-akses-operator
```

Isi kode operator yang tidak kosong, simpan sendiri, dan masukkan kode yang sama di panel Kontrol manual. Tidak ada batas minimal panjang. Kode hanya berada dalam state halaman browser, tidak disimpan ke localStorage. Seluruh pengiriman memakai HTTPS. `MQTT_CONTROL_PASSWORD` dan akun backend tidak pernah dikirim ke browser. Kode operator memberi akses semua kontrol perangkat tunggal ini; untuk banyak operator, ganti dengan login dan otorisasi per pengguna.

Pertahankan `SUPABASE_URL`, `SUPABASE_SECRET_KEY`, dan `DEVICE_INGEST_TOKEN` yang sudah ada. Token perangkat juga dipakai sebagai kunci HMAC perintah dan harus tetap identik di Vercel dan `device_token.h`. Jangan memasukkan secret ke `NEXT_PUBLIC_*`.

Firmware: salin `mqtt_config.example.h` menjadi `mqtt_config.h`, isi `MQTT_URI` (`mqtts://HOST:8883`), `MQTT_USERNAME`, `MQTT_PASSWORD` dengan akun ESP32. File ini diabaikan Git. Upload ulang sketch utama. Jika belum diisi, serial menjelaskan MQTT belum dikonfigurasi; arsip HTTPS dan pelampung lokal tetap berjalan. Tidak perlu library Arduino tambahan: memakai ESP-MQTT bawaan core ESP32 3.3.12.

## Protokol dan kontrol

- `telemetry`: JSON sensor `timestamp` Unix ms, `ph`, `tds`, `temperature`, flag kalibrasi, opsional `waterFull`; retained. pH tanpa kalibrasi tidak dianggap nol.
- `state`: JSON `timestamp`, `activeOutput`, `autoFillEnabled`, `fillTimedOut`; retained, diperbarui setiap perubahan dan setiap 4 detik. Ini konfirmasi output GPIO program, bukan sensor arus atau pembuktian aliran cairan.
- `availability`: `online` / Last Will `offline`; retained.
- `command`: JSON `id` (32 karakter hex), `output`, `durationMs`, `expiresAt`, `signature`; QoS 1, **tidak retained**, clean session. Backend menandatangani HMAC-SHA256 dari `id|output|durationMs|expiresAt`.
- `ack`: JSON `id`, `status` (`running`, `completed`, `rejected`), `reason`, `timestamp`; QoS 1, tidak retained. PUBACK broker hanya berarti terkirim, bukan relay berhasil.

Firmware menolak tanda tangan salah, perintah retained/kedaluwarsa/sebelum boot, duplikat, paket terlalu besar, output tidak dikenal, dan durasi di luar 100–2.000 ms. Cache ID tidak menggusur perintah yang belum kedaluwarsa. Mode manual dibatasi satu output sekaligus. Web tidak mengulang perintah otomatis setelah timeout.

Tombol A/B/Up/Down/Isi/Kurangi menjalankan pulsa 2 detik. Kontrol manual menghentikan isi otomatis; aktifkan lagi lewat tombol Isi otomatis atau `isi auto`. Air masuk ditolak jika penuh atau posisi pelampung belum diketahui. Valve keluar dan pompa dosis hanya pulsa manual, belum ada dosing otomatis. Koneksi MQTT putus saat pulsa: output manual dimatikan; koneksi macet dibatasi timer lokal 2 detik. `stop` menghentikan seluruh output dan isi otomatis. Perintah serial dan web berbagi kunci pengendali sehingga tidak saling menimpa.

Live berumur lebih dari 20 detik tidak dianggap online. Kontrol membutuhkan state MQTT terbaru; stop tetap tersedia saat uji debit serial menahan sampling sensor. Web menampilkan “Menunggu” sampai ESP32 membalas; timeout tidak ditampilkan sebagai sukses. Bacaan terakhir tetap bisa terlihat dengan label tidak terbaru, bukan angka nol buatan.

## Pemetaan tetap

- IN1 air masuk GPIO25; IN2 air keluar GPIO26.
- IN5 A GPIO16; IN6 B GPIO17; IN7 pH Up GPIO18; IN8 pH Down GPIO19.
- Float GPIO27–GND, INPUT_PULLUP. Angkat penuh dan ketik `level full` jika posisi belum disimpan.
- ADS1115 SDA21/SCL22; pH A0 melalui pembagi 20k/10k (×3); TDS A1; suhu GPIO4.

Kalibrasi Preferences dipertahankan. Isi otomatis lokal tetap bekerja tanpa MQTT: rendah 1 detik → IN1 ON, penuh → OFF, batas sementara 30 detik → terkunci. Setelah restart, mode isi otomatis kembali aktif jika posisi penuh tersimpan. Batas pengisian belum disesuaikan dengan debit air nyata.

Skema Supabase tidak berubah: `device_telemetry` + trigger arsip `sensor_readings`, RLS baca publik/perangkat tunggal. Retensi otomatis dan CSV belum ditambahkan.

## Pemeriksaan

`npm run lint`, `npm run build`, dan `node --experimental-strip-types src/lib/mqtt-command.test.mjs`. Tes firmware pada folder `tests/` memakai compiler C++ host; compile Arduino dengan board `esp32:esp32:esp32`. Setelah broker diisi, uji data 4 detik, ACK kontrol, stop, float penuh, kehilangan jaringan, serta arsip ketika browser ditutup. Jangan menganggap build lokal sebagai bukti relay fisik/deployment berhasil.
