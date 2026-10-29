# Telemetri Aksara

Alur: ESP32 → HTTPS `https://demadaya.vercel.app/api/ingest` → Supabase → dashboard Realtime.

`device_telemetry` menyimpan data terbaru. Trigger mengarsipkan sampel pertama setiap menit ke `sensor_readings`. Tabel dibatasi untuk `esp32-01`; RLS mengizinkan baca publik, sedangkan penulisan hanya melalui backend Vercel yang memeriksa token perangkat. Tidak ada secret key Supabase di browser atau firmware.

Server memakai `SUPABASE_URL`, `SUPABASE_SECRET_KEY`, dan `DEVICE_INGEST_TOKEN` dari environment. Token perangkat yang sama ada pada header lokal `device_token.h` di sketch Arduino. `.env.local`, `secrets.h`, dan `device_token.h` tidak boleh masuk Git. Secret key yang pernah dibagikan harus dinonaktifkan pada Supabase API Keys; integrasi ini tidak menggunakan key tersebut.

Payload ESP32 memuat `timestamp` Unix milidetik, `ph`, `tds`, `temperature`, `phCalibrated`, `tdsCalibrated`, dan opsional `waterFull`. Nilai yang tidak tersedia dikirim kosong; pH tanpa kalibrasi tidak dianggap nol. Pelampung belum dipetakan. Request melebihi 2 KB, token salah, nilai di luar batas, atau sampel lebih tua 5 menit ditolak.

Dashboard memuat arsip hari ini (WIB), termasuk setelah refresh, dan mengelompokkan TDS dalam enam periode 4 jam di Beranda. Grafik tab Data memakai 30 kiriman langsung terakhir sejak halaman dibuka, mengikuti siklus ESP32 4 detik. Pengelompokan 4 jam bukan jeda pembaruan Beranda; grafik tetap diperbarui saat sampel tersedia. Data terakhir berumur 20 detik diberi status tidak terbaru. Pengarsipan hanya dimulai saat data benar-benar diterima; tidak ada data historis buatan.

Kalibrasi Preferences ESP32 tetap tersedia. Semua relay OFF dalam sketch pengujian; tombol web masih simulasi. Pengiriman jaringan memiliki timeout sehingga sampling dapat tertunda ketika request gagal. Retensi otomatis dan ekspor CSV belum diterapkan.

Skema database ada di `supabase/migrations/202610290001_sensor_monitoring.sql` dan sudah diterapkan ke proyek Supabase. Skrip dan panduan setup sementara sudah dihapus.
