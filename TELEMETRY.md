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

Tombol A/B/Up/Down/Isi/Kurangi menjalankan pulsa manual 2 detik. Panel Kontrol membuka kode operator dan pengisian otomatis dalam popup. Kontrol manual menjeda otomatis tanaman dan menghentikan isi otomatis; aktifkan lagi melalui profil tanaman atau pengisian saja lewat popup/`isi auto`. Air masuk ditolak jika penuh atau posisi pelampung belum diketahui. Valve keluar tetap manual. Koneksi MQTT putus saat pulsa: output manual dimatikan; koneksi macet dibatasi timer lokal 2 detik. `stop` menghentikan seluruh output dan isi otomatis. Perintah serial dan web berbagi kunci pengendali sehingga tidak saling menimpa.

Live berumur lebih dari 20 detik tidak dianggap online. Kontrol membutuhkan state MQTT terbaru; stop tetap tersedia saat uji debit serial menahan sampling sensor. Web menampilkan “Menunggu” sampai ESP32 membalas; timeout tidak ditampilkan sebagai sukses. Bacaan terakhir tetap bisa terlihat dengan label tidak terbaru, bukan angka nol buatan.

## Pemetaan tetap

- IN1 air masuk GPIO15; IN2 air keluar GPIO2 (sesuai PCB terbaru).
- IN5 A GPIO16; IN6 B GPIO17; IN7 pH Up GPIO18; IN8 pH Down GPIO19.
- Float GPIO27–GND, INPUT_PULLUP. Angkat penuh dan ketik `level full` jika posisi belum disimpan.
- ADS1115 SDA21/SCL22; pH A0 melalui pembagi 20k/10k (×3); TDS A1; suhu GPIO4.

Kalibrasi Preferences dipertahankan. Isi otomatis yang sudah diaktifkan tetap bekerja lokal tanpa MQTT: rendah 1 detik → IN1 ON, penuh → OFF, batas waktu profil (default 30 detik) → terkunci. Setelah restart, profil aktif dan target tetap diingat, tetapi semua output dan otomatis dijeda sampai operator mengaktifkan kembali. Batas pengisian belum disesuaikan dengan debit air nyata.

Skema Supabase tidak berubah: `device_telemetry` + trigger arsip `sensor_readings`, RLS baca publik/perangkat tunggal. Retensi otomatis dan CSV belum ditambahkan.

## Pemeriksaan

### Profil tanaman

Menu Tanaman menampilkan kartu terpisah. Popup mengedit nama, foto, target pH/TDS/suhu, skala ppm, volume tandon, dan batas pulsa. Mode Manual/Otomatis hanya ada di pusat Kontrol pada Beranda. Popup Akses operator memuat kode, pilihan isi air/nutrisi/pH otomatis, dan Hentikan semua. Pompa manual dikunci saat mode otomatis dipilih. Kode operator hanya disimpan dalam memori sesi halaman dan digunakan bersama popup Tanaman.

`profile-set`, `mode-auto`, dan `mode-manual` memakai topic command yang sama, durasi nol dan `settings` berupa string JSON `{revision, profile}`. HMAC menambahkan string persis tersebut: `id|output|0|expiresAt|settings`. Perintah mode hanya boleh menyasar profil aktif, dan hanya mengubah mode/pilihan otomatis tanpa mengubah target. Perintah profil mempertahankan mode dan pilihan otomatis pusat kontrol; mengganti tanaman tidak menyalakan ulang otomatis yang sedang dijeda. ESP32 menolak revisi yang tidak cocok, profil tidak valid, atau penyimpanan gagal. ACK completed hanya setelah profil tersimpan atomik di Preferences `plant-cfg/profiles`. `state.plants` membawa revisi, profil aktif, hingga 8 profil, mode yang diminta, armed, dan alasan aktivitas. Snapshot lengkap retained QoS1 dikirim saat perubahan, reconnect, dan setiap 60 detik; heartbeat 4 detik non-retained hanya membawa metadata. Browser menggabungkan heartbeat dengan profil dari revisi yang sama untuk menghemat lalu lintas. Semua browser mengikuti state yang dikonfirmasi ESP32; tidak ada sukses optimistis atau ACL tambahan.

Target Beranda/Data dan navigasi kontrol mengikuti profil aktif; riwayat lama dibandingkan dengan acuan profil saat ini. Supabase tetap mengarsip sensor seperti sebelumnya. Profil awal Kangkung mengikuti proyek; Selada memakai acuan OSU yang ditautkan di popup.

Foto dikompresi dan dipotong 4:3 di browser, dikirim ke `/api/plants/image` dengan kode operator dan pemeriksaan same-origin. Server membatasi 1 MB, memeriksa signature JPG/PNG/WebP, dan menyimpan di bucket publik `plant-images` menggunakan `SUPABASE_URL`/`SUPABASE_SECRET_KEY` yang sudah ada. Bucket dibuat saat unggahan pertama. ESP32 hanya menyimpan URL foto, bukan file. Mengganti/menghapus foto pada profil tidak menghapus objek lama dari Storage; pembersihan objek tak terpakai belum otomatis.

Dosing memakai pulsa pendek berdasarkan batas atas spesifikasi pompa 100 mL/menit; UI menampilkan rentang estimasi 19–100 mL/menit tanpa input debit. Ini tidak memastikan volume aktual atau rasio A:B aktual. Selisih ppm bukan konversi langsung ke mL. ESP32 menambah A, menunggu pencampuran, menambah B, menunggu lagi, lalu menilai sensor baru. Koreksi pH memilih satu arah. TDS tinggi ditahan untuk koreksi air manual. Suhu dipantau sebagai batas kerja; tidak ada aktuator suhu.

Dosing otomatis memerlukan waktu valid, sensor terbaru ≤12 detik, kalibrasi relevan valid, air penuh, suhu dalam acuan, dan MQTT terhubung. Setiap gangguan mematikan pompa dosis dan memulai kembali waktu pencampuran. Durasi pulsa 0,1–2 detik, jeda minimal 60 detik (default 180), dan anggaran harian per pompa dibatasi. Anggaran A+B dicadangkan dan ditulis ke Preferences sebelum relay dinyalakan, tetap dihitung jika proses dibatalkan, dan memakai hari UTC tanpa reset saat jam mundur. Kontrol manual/kalibrasi/stop menjeda otomatis sampai Otomatis dipilih kembali di pusat Kontrol; restart juga menjeda.

Firmware lama tetap terbaca, tetapi menu menampilkan profil contoh dan menonaktifkan penerapan sampai firmware baru mengirim `state.plants`. Upload firmware dan deploy web diperlukan untuk aktivasi penuh. Pengujian host/kompilasi tidak membuktikan debit pompa, pencampuran, atau aliran fisik.

### Kalibrasi web

TDS langsung memakai koreksi proporsional setelah satu titik (500 atau 1.000 ppm) tersimpan. Setelah kedua titik tersedia, pembacaan pada rentang 500–1.000 memakai interpolasi dua titik. Di bawah 500, koreksi proporsional titik 500 dipertahankan agar garis dua titik tidak diekstrapolasi dengan offset negatif. Ini mengasumsikan nol pembacaan dasar mewakili nol konduktivitas; akurasi rentang rendah perlu diverifikasi dengan standar tambahan atau alat pembanding. Status `tdsCalibrated` dan izin dosing otomatis tetap memerlukan kedua titik valid; satu titik hanya membantu pemeriksaan sementara.

Tegangan TDS negatif tidak dianggap sebagai 0 ppm: web menyembunyikan angka yang tidak valid, dan ESP32 mengirim pembacaan tidak tersedia serta menahan dosing TDS sampai sinyal kembali valid. Titik kalibrasi tersimpan tetap dipertahankan.

Kalibrasi TDS memakai standar 500/1.000 ppm dan pembanding Air keran. Operator wajib mengisi angka alat genggam untuk sampel yang sama (lebih dari 0 dan kurang dari 500 ppm); tidak ada default 265 ppm. `cal-tdsref` mengirim `settings` berisi `referencePpm`, terikat HMAC. ESP32 memvalidasi nilai, kestabilan, dan urutan titik, lalu menyimpan ppm beserta tegangan/base saat tombol Simpan ditekan.

Pembanding terpisah di `tdsLowRef` mengikat pasangan base standar. Blob lama berukuran 16 byte dari percobaan 265 diabaikan; pH dan standar 500/1.000 di `webPoints` tetap utuh. Perubahan standar menonaktifkan pembanding sampai disimpan lagi. Interpolasi memetakan titik keran ke nilai operator dan mempertahankan 500/1.000; di bawah keran gain melalui origin. Tidak ada koreksi nol probe kering. Model `tap-reference-input-v4` membawa `tdsReferencePpm` dan `tdsReferenceVoltage`; ini penyesuaian terhadap pembanding, bukan bukti akurasi independen. Perlu upload ESP32 dan deploy web; topic/ACL tidak berubah.

Halaman Perangkat membuka detail lokal untuk semua komponen. pH/TDS menyediakan antarmuka kalibrasi lewat perintah bertanda tangan `cal-start`, `cal-end`, `cal-ph401`, `cal-ph686`, `cal-ph918`, `cal-tds500`, dan `cal-tds1000` pada topic command yang sama. Durasi perintah ini nol; TTL tetap 10 detik. Tidak perlu topic/ACL baru.

Upload firmware terbaru dan deploy web sebelum digunakan. Firmware lama tetap bisa dipantau/dikontrol; tombol kalibrasi dikunci jika payload kalibrasi belum diterima. `state.calibrationActive` mengunci kontrol; `telemetry.calibration` membawa tegangan mentah, titik tersimpan, dan kestabilan. Titik disimpan atomik sebagai satu blob Preferences `sensor-cal/webPoints`; nilai legacy dimigrasikan saat pertama kali menyimpan. Serial Monitor tetap dapat digunakan di luar sesi web.

Mode kalibrasi menghentikan semua output dan isi otomatis, menolak perintah pompa selama sesi, dan berakhir setelah 120 detik tanpa perintah atau saat MQTT putus. Pengisian otomatis tidak dilanjutkan sendiri. Pembacaan buffer tidak dimasukkan ke grafik/arsip selama sesi. Kembalikan probe ke tandon sebelum mengakhiri sesi. Menutup dialog tidak mengakhiri sesi secara otomatis.

TDS menunggu tiga pembacaan (interval 4 detik), rentang median dan seluruh sampel A1 maksimal 0,01 V, serta suhu valid. pH memakai penyimpanan manual median 101 sampel valid dari sesi aktif; indikator kestabilan tetap dihitung dari tiga median dan 80% sampel tengah dengan ambang 0,015 V Po, tetapi bukan syarat Simpan. Ini bukan deteksi probe terendam atau verifikasi jenis buffer. Urutan titik pH yang bertentangan dan titik TDS terbalik ditolak. ACK `completed` baru dikirim sesudah penulisan Preferences berhasil; web tidak menyimpan sukses palsu secara lokal.

`npm run lint`, `npm run build`, dan `node --experimental-strip-types src/lib/mqtt-command.test.mjs`. Tes firmware pada folder `tests/` memakai compiler C++ host; compile Arduino dengan board `esp32:esp32:esp32`. Setelah broker diisi, uji data 4 detik, ACK kontrol, stop, float penuh, kehilangan jaringan, serta arsip ketika browser ditutup. Jangan menganggap build lokal sebagai bukti relay fisik/deployment berhasil.


Khusus pH, `calibration.phReady` menandakan median 101 sampel valid dari sesi aktif tersedia untuk penyimpanan manual. `phStable` tetap melaporkan kestabilan tetapi tidak lagi mengunci Simpan pada perangkat terbaru. Pengguna memilih buffer dan mengonfirmasi probe; ESP tetap memvalidasi titik, menolak sampel sesi lama/tegangan tidak valid, dan menyimpan median terbaru, bukan bacaan ADC tunggal. Tidak ada klaim akurasi hanya dari ACK penyimpanan. TDS tetap memerlukan jendela stabil. Upload ESP dan deploy web diperlukan; web tetap memakai phStable pada program perangkat lama.


`cal-phreset` memulai ulang titik pH saja dalam sesi kalibrasi aktif. Web menampilkan Ulang kalibrasi pH dengan konfirmasi eksplisit jika `phResetSupported` tersedia. Perintah tetap memakai autentikasi operator, HMAC dan TTL; tidak memerlukan stabilitas atau tegangan valid karena tidak mengambil sampel. ESP menyimpan snapshot dengan hanya ph401/ph686/ph918 menjadi NAN secara atomik melalui webPoints; seluruh titik TDS dan pembanding tdsLowRef tetap utuh. Kegagalan tulis mempertahankan kalibrasi aktif. Titik baru lalu dibandingkan hanya dengan titik yang disimpan sesudah reset; perlindungan titik bertentangan tetap berlaku.


Pilihan Skala TDS 500/700 dihapus dari form tanaman karena tidak digunakan untuk menghitung ppm atau keputusan pompa. Target menggunakan ppm hasil kalibrasi sensor. Field tdsScale tetap diteruskan tanpa perubahan untuk kompatibilitas profil tersimpan dan validasi ESP32; tidak ada perubahan kalibrasi/NVS atau kebutuhan upload ESP untuk penghapusan kontrol ini.
