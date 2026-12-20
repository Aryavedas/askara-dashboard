import { Activity, Droplets, FlaskConical, Thermometer } from "lucide-react";

export const telemetry = { ph: 6.12, tds: 822, temperature: 25.8 };

export const metrics = [
  { label: "pH", value: telemetry.ph.toFixed(2), target: "Target 5,5–6,5", icon: Droplets },
  { label: "TDS", value: telemetry.tds, unit: "ppm", target: "Target 750–900", icon: Activity },
  { label: "Suhu", value: telemetry.temperature.toFixed(1), unit: "°C", target: "Normal", icon: Thermometer },
];

export const dosingOutputs = [
  { id: "ab", label: "Nutrisi AB Mix", pin: "IN5 + IN6", icon: FlaskConical },
  { id: "up", label: "pH Up", pin: "IN7", icon: Droplets },
  { id: "down", label: "pH Down", pin: "IN8", icon: Droplets },
];
