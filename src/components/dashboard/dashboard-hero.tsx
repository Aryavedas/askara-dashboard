"use client";

import Image from "next/image";
import { CloudMoon, CloudSun, Droplets, MapPin, Wind } from "lucide-react";
import { useEffect, useState } from "react";
import { heroImageAt, timePeriodAt } from "./hero-image";

const DEMANGAN = { latitude: -7.704722, longitude: 110.755556 };
const weatherLabel: Record<number, string> = {
  0: "Cerah", 1: "Cerah Berawan", 2: "Berawan", 3: "Mendung",
  45: "Berkabut", 48: "Berkabut", 51: "Gerimis", 53: "Gerimis", 55: "Gerimis",
  61: "Hujan Ringan", 63: "Hujan", 65: "Hujan Lebat", 80: "Hujan Lokal",
  81: "Hujan Lokal", 82: "Hujan Lebat", 95: "Badai Petir",
};

export function DashboardHero() {
  const [now, setNow] = useState<Date | null>(null);
  const heroImage = now ? heroImageAt(now) : "/greenhouse-hero-wide-pagi.png";
  const [weather, setWeather] = useState({
    temp: 28,
    condition: "Memuat cuaca",
    humidity: 65,
    windSpeed: 12,
  });

  useEffect(() => {
    const updateTime = () => setNow(new Date());
    updateTime();
    const refresh = window.setInterval(updateTime, 60 * 1000);
    return () => window.clearInterval(refresh);
  }, []);

  useEffect(() => {
    const loadWeather = async () => {
      try {
        const response = await fetch(
          `https://api.open-meteo.com/v1/forecast?latitude=${DEMANGAN.latitude}&longitude=${DEMANGAN.longitude}&current=temperature_2m,relative_humidity_2m,weather_code,wind_speed_10m&timezone=Asia%2FJakarta`,
        );
        if (!response.ok) return;

        const { current } = await response.json();
        setWeather({
          temp: Math.round(current.temperature_2m),
          condition: weatherLabel[current.weather_code] ?? "Cuaca berubah",
          humidity: current.relative_humidity_2m,
          windSpeed: Math.round(current.wind_speed_10m),
        });
      } catch {
        // Nilai awal tetap tampil jika API cuaca tidak dapat dihubungi.
      }
    };

    loadWeather();
    const refresh = window.setInterval(loadWeather, 10 * 60 * 1000);
    return () => window.clearInterval(refresh);
  }, []);

  const WeatherIcon = now && timePeriodAt(now) === "night" ? CloudMoon : CloudSun;
  const today = now
    ? new Intl.DateTimeFormat("id-ID", {
        weekday: "short",
        day: "numeric",
        month: "short",
        timeZone: "Asia/Jakarta",
      }).format(now)
    : "";

  return (
    <section
      className="relative mb-2 flex min-h-32 items-end justify-end overflow-hidden rounded-2xl border border-[var(--line)] p-2.5 min-[720px]:mb-3 min-[720px]:min-h-52.5 min-[720px]:rounded-3xl min-[720px]:p-4"
      aria-label="Ilustrasi dan status iklim greenhouse hidroponik"
    >
      {/* Background Ilustrasi Utuh Tanpa Overlay Gelap */}
      <Image
        className="object-cover object-left-100 min-[520px]:object-left-1/2"
        src={heroImage}
        alt="Greenhouse hidroponik Aksara"
        fill
        priority
        unoptimized
        sizes="(min-width: 1024px) 1080px, 100vw"
      />

      {/* Compact Floating Badge di Pojok Kanan Bawah (Mobile & Desktop) */}
      <div className="relative z-10 flex flex-col items-end gap-1.5">
        {/* Kapsul Kecil Lokasi & Tanggal */}
        <div className="inline-flex items-center gap-1.5 rounded-full border border-[var(--line)]/60 bg-[var(--surface)]/80 px-2.5 py-0.5 text-[10px] font-medium text-[var(--ink)] backdrop-blur-md">
          <MapPin className="h-2.5 w-2.5 text-[var(--accent)]" />
          <span>Demangan</span>
          {today && (
            <>
              <span className="text-neutral-300">•</span>
              <span className="font-semibold text-[var(--ink)]">{today}</span>
            </>
          )}
        </div>

        {/* Kapsul Utama Data Cuaca */}
        <div className="flex items-center flex-wrap justify-end gap-x-2 gap-y-1 rounded-xl border border-[var(--line)]/70 bg-[var(--surface)]/85 px-3 py-1.5 text-[var(--ink)] backdrop-blur-md min-[720px]:gap-3.5 min-[720px]:px-3.5 min-[720px]:py-2">
          {/* Suhu & Kondisi */}
          <div className="flex items-center gap-2">
            <WeatherIcon className="h-4 w-4 shrink-0 text-[var(--accent)] min-[720px]:h-5 min-[720px]:w-5" />
            <div className="flex items-baseline gap-1.5">
              <span className="text-base font-bold leading-none tracking-tight text-[var(--ink)] min-[720px]:text-xl">
                {weather.temp}°C
              </span>
              <span className="text-[11px] font-medium text-[var(--accent)] min-[720px]:text-xs">
                {weather.condition}
              </span>
            </div>
          </div>

          {/* Divider */}
          <div className="h-3.5 w-px bg-neutral-300/80" />

          {/* Kelembapan & Angin */}
          <div className="flex items-center gap-2 text-[10px] font-medium text-[var(--muted)] min-[720px]:gap-2.5 min-[720px]:text-[11px]">
            <span className="flex items-center gap-0.5" title="Kelembapan Udara">
              <Droplets className="h-3 w-3 text-[var(--accent)]" />
              {weather.humidity}%
            </span>
            <span className="flex items-center gap-0.5" title="Kecepatan Angin">
              <Wind className="h-3 w-3 text-[var(--muted)]" />
              {weather.windSpeed} km/j
            </span>
          </div>
        </div>
      </div>
    </section>
  );
}