import type { DashboardTab } from "./dashboard-navigation";
import { LEGACY_TARGETS, type PlantProfile } from "../../lib/plant-settings.ts";
export type SmartDestination = { tab: DashboardTab; target: string; message: string };
export type SmartNavigate = (destination: SmartDestination) => void;
export function sensorDestination(sensor: string, value?: number, profile: PlantProfile = LEGACY_TARGETS): SmartDestination {
  if (sensor === "water") return { tab: "home", target: "control-valve-in", message: "Tombol Isi Air sudah ditandai. Pastikan tandon masih punya ruang sebelum diisi." };
  if (sensor === "ph") return { tab: "home", target: value !== undefined && value > profile.phMax ? "control-down" : "control-up", message: value !== undefined && value > profile.phMax ? "pH di atas target tanaman. Gunakan pH Down bertahap, tunggu tercampur, lalu cek lagi." : "Ini kontrol pH Up. Pakai hanya saat pH di bawah target tanaman." };
  if (sensor === "tds") return { tab: "home", target: value !== undefined && value > profile.tdsMax ? "control-valve-in" : "control-a", message: value !== undefined && value > profile.tdsMax ? "TDS di atas target tanaman. Koreksi air bertahap setelah memeriksa kapasitas tandon." : "Tambahkan A dan B sesuai rasio produk hanya saat TDS di bawah target tanaman." };
  return { tab: "devices", target: "device-temperature", message: "Ini sensor suhu airmu. Kalau bacaannya di luar rentang, cek posisi probe dan sirkulasi air." };
}
