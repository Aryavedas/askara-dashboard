import { Activity, Droplets, FlaskConical, Thermometer, Waves } from "lucide-react";

export const telemetry = { ph: 6.12, tds: 822, temperature: 25.8, waterFull: true };

export const chartData = [
  { time: "00", tds: 776 }, { time: "04", tds: 792 }, { time: "08", tds: 806 },
  { time: "12", tds: 788 }, { time: "16", tds: 816 }, { time: "20", tds: 804 }, { time: "24", tds: 822 },
];

export const metrics = [
  { label: "pH", value: telemetry.ph.toFixed(2), target: "Target 5,5–6,5", icon: Droplets },
  { label: "TDS", value: telemetry.tds, unit: "ppm", target: "Target 750–900", icon: Activity },
  { label: "Suhu", value: telemetry.temperature.toFixed(1), unit: "°C", target: "Normal", icon: Thermometer },
  { label: "Level air", value: telemetry.waterFull ? "Penuh" : "Perlu diisi", target: "", icon: Waves },
];

export const dosingOutputs = [
  { id: "a", label: "Nutrisi A", pin: "IN5", icon: FlaskConical },
  { id: "b", label: "Nutrisi B", pin: "IN6", icon: FlaskConical },
  { id: "up", label: "pH Up", pin: "IN7", icon: Droplets },
  { id: "down", label: "pH Down", pin: "IN8", icon: Droplets },
];
