import type { DashboardTab } from "./dashboard-navigation";
import { LEGACY_TARGETS, type PlantProfile } from "../../lib/plant-settings.ts";
export type SmartDestination = { tab: DashboardTab; target: string; message: string };
export type SmartNavigate = (destination: SmartDestination) => void;
export function sensorDestination(sensor: string, value?: number, profile: PlantProfile = LEGACY_TARGETS): SmartDestination {
  if (sensor === "ph") return { tab: "home", target: value !== undefined && value > profile.phMax ? "control-down" : "control-up", message: value !== undefined && value > profile.phMax ? "pH di atas target tanaman. Gunakan pH Down bertahap, tunggu tercampur, lalu cek lagi." : "Ini kontrol pH Up. Pakai hanya saat pH di bawah target tanaman." };
  if (sensor === "tds") return { tab: value !== undefined && value > profile.tdsMax ? "data" : "home", target: value !== undefined && value > profile.tdsMax ? "data-tds" : "control-ab", message: value !== undefined && value > profile.tdsMax ? "TDS di atas target tanaman. Koreksi air bertahap setelah memeriksa kapasitas tandon." : "Nutrisi AB Mix bekerja bersama hanya saat TDS di bawah target tanaman." };
  return { tab: "devices", target: "device-temperature", message: "Ini sensor suhu airmu. Kalau bacaannya di luar rentang, cek posisi probe dan sirkulasi air." };
}
