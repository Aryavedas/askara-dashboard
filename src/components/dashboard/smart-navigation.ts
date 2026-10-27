import type { DashboardTab } from "./dashboard-navigation";
export type SmartDestination = { tab: DashboardTab; target: string; message: string };
export type SmartNavigate = (destination: SmartDestination) => void;
export function sensorDestination(sensor: string, value?: number): SmartDestination {
  if (sensor === "water") return { tab: "home", target: "control-valve-in", message: "Tombol Isi Air sudah ditandai. Pastikan tandon masih punya ruang sebelum diisi." };
  if (sensor === "ph") return { tab: "home", target: value !== undefined && value > 6.5 ? "control-down" : "control-up", message: value !== undefined && value > 6.5 ? "pH sedang tinggi. Gunakan pH Down sedikit dulu, tunggu tercampur, lalu cek lagi." : "Ini kontrol pH Up. Pakai hanya saat pH rendah, sedikit dulu lalu cek lagi." };
  if (sensor === "tds") return { tab: "home", target: value !== undefined && value > 900 ? "control-valve-in" : "control-a", message: value !== undefined && value > 900 ? "TDS sedang tinggi. Tambahkan air bersih bertahap. Kalau tandon penuh, kurangi larutannya dulu." : "Kontrol A dan B ada di sini. Tambahkan sesuai rasio produk hanya saat TDS rendah." };
  return { tab: "devices", target: "device-temperature", message: "Ini sensor suhu airmu. Kalau bacaannya di luar rentang, cek posisi probe dan sirkulasi air." };
}
