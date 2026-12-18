"use client";

import Image from "next/image";
import { CloudMoon, CloudSun, Droplets, MapPin, Radio, WifiOff, Wind } from "lucide-react";
import { useEffect, useState } from "react";
import { heroImageAt, timePeriodAt } from "./hero-image";

const DEMANGAN = { latitude: -7.704722, longitude: 110.755556 };
const weatherLabel: Record<number, string> = {
  0: "Cerah", 1: "Cerah Berawan", 2: "Berawan", 3: "Mendung",
  45: "Berkabut", 48: "Berkabut", 51: "Gerimis", 53: "Gerimis", 55: "Gerimis",
  61: "Hujan Ringan", 63: "Hujan", 65: "Hujan Lebat", 80: "Hujan Lokal",
  81: "Hujan Lokal", 82: "Hujan Lebat", 95: "Badai Petir",
};

export function DashboardHero({ connected = false, timestamp, onOpenWifi }: { connected?: boolean; timestamp?: string; onOpenWifi: () => void }) {
  const [now, setNow] = useState<Date | null>(null);
  const heroImage = now ? heroImageAt(now) : "/greenhouse-hero-wide-pagi.png";
  const [weather, setWeather] = useState<{ temp: number; condition: string; humidity: number; windSpeed: number } | null>(null);
  const [weatherUnavailable, setWeatherUnavailable] = useState(false);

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
        if (!response.ok) throw new Error("Weather unavailable");

        const { current } = await response.json();
        if (![current?.temperature_2m, current?.relative_humidity_2m, current?.weather_code, current?.wind_speed_10m].every(value => typeof value === "number" && Number.isFinite(value))) throw new Error("Invalid weather");
        setWeather({
          temp: Math.round(current.temperature_2m),
          condition: weatherLabel[current.weather_code] ?? "Cuaca berubah",
          humidity: current.relative_humidity_2m,
          windSpeed: Math.round(current.wind_speed_10m),
        });
        setWeatherUnavailable(false);
      } catch {
        setWeatherUnavailable(true);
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
      className="relative mb-3 flex min-h-32 items-end justify-between gap-2 overflow-hidden rounded-md border border-[var(--line)] p-2.5 min-[720px]:mb-5 min-[720px]:min-h-52.5 min-[720px]:rounded-md min-[720px]:p-4"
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

      <button type="button" onClick={onOpenWifi} aria-label="Buka pengaturan jaringan Wi-Fi ESP32" className="absolute right-2.5 top-2.5 z-10 max-w-[58%] rounded-md border border-[var(--line)]/60 bg-[var(--surface)]/90 px-2.5 py-2 text-left text-[var(--ink)] shadow-sm backdrop-blur-md transition-colors hover:bg-[var(--surface)] focus-visible:outline focus-visible:outline-2 focus-visible:outline-[var(--accent)] sm:hidden">
        <p role="status" className="flex items-center gap-1 text-[9px] font-medium"><span aria-hidden="true" className={`h-1.5 w-1.5 shrink-0 rounded-md ${connected ? "bg-[var(--accent)]" : "bg-neutral-400"}`} />{connected ? "Perangkat terhubung" : timestamp ? "Perangkat offline" : "Menunggu ESP32"}</p>
        <p className="mt-0.5 text-[8px] leading-relaxed text-[var(--muted)]">{connected ? "Data langsung" : timestamp ? "Pembacaan terakhir" : "Menunggu data"}</p>
        {timestamp && <time dateTime={timestamp} className="mt-1 block whitespace-nowrap text-[8px] tabular-nums text-[var(--muted)]">{new Date(timestamp).toLocaleTimeString("id-ID", { timeZone: "Asia/Jakarta", hour: "2-digit", minute: "2-digit", second: "2-digit" })} WIB</time>}
      </button>
      <button type="button" onClick={onOpenWifi} aria-label="Buka pengaturan jaringan Wi-Fi ESP32" className="relative z-10 hidden max-w-[42%] rounded-md border border-[var(--line)]/60 bg-[var(--surface)]/85 px-3 py-2 text-left text-[var(--ink)] backdrop-blur-md transition-colors hover:bg-[var(--surface)] focus-visible:outline focus-visible:outline-2 focus-visible:outline-[var(--accent)] sm:block">
        <p role="status" className="flex items-center gap-1 text-[9px] font-medium sm:text-xs">{connected ? <Radio aria-hidden="true" className="h-3 w-3 shrink-0 text-[var(--accent)]" /> : <WifiOff aria-hidden="true" className="h-3 w-3 shrink-0 text-[var(--muted)]" />}{connected ? "Perangkat terhubung" : timestamp ? "Perangkat offline" : "Menunggu ESP32"}</p>
        <p className="mt-0.5 text-[8px] leading-relaxed text-[var(--muted)] sm:text-[10px]">{connected ? "Data langsung dari tandon" : timestamp ? "Pembacaan terakhir" : "Menunggu data dari tandon"}</p>
        {timestamp && <time dateTime={timestamp} className="mt-1 block whitespace-nowrap text-[8px] tabular-nums text-[var(--muted)] sm:text-[10px]">{new Date(timestamp).toLocaleTimeString("id-ID", { timeZone: "Asia/Jakarta", hour: "2-digit", minute: "2-digit", second: "2-digit" })} WIB</time>}
      </button>
      <div className="absolute bottom-2.5 right-2.5 z-10 rounded-md border border-[var(--line)]/60 bg-[var(--surface)]/85 px-2.5 py-1.5 text-[var(--ink)] backdrop-blur-md sm:hidden">
        <p className="flex items-center justify-end gap-1 text-[8px] text-[var(--muted)]"><MapPin aria-hidden="true" className="h-2.5 w-2.5" />Demangan{today ? ` · ${today}` : ""}</p>
        <div className="mt-1 flex items-center gap-1.5"><WeatherIcon aria-hidden="true" className="h-4 w-4 shrink-0 text-[var(--accent)]" /><strong className="text-base font-semibold leading-none">{weather ? `${weather.temp}°C` : "—°C"}</strong><span className="max-w-24 truncate text-[10px] text-[var(--accent)]" title={weatherUnavailable ? "Cuaca belum diperbarui" : weather?.condition}>{weatherUnavailable ? "Belum diperbarui" : weather?.condition ?? "Memuat cuaca"}</span></div>
        <div className="mt-1 flex items-center justify-end gap-2.5 text-[9px] text-[var(--muted)]"><span className="flex items-center gap-1" title="Kelembapan udara"><Droplets aria-hidden="true" className="h-2.5 w-2.5" />{weather?.humidity ?? "—"}%</span><span className="flex items-center gap-1" title="Kecepatan angin"><Wind aria-hidden="true" className="h-2.5 w-2.5" />{weather?.windSpeed ?? "—"} km/j</span></div>
      </div>
      <div className="relative z-10 ml-auto hidden flex-col items-end gap-1.5 sm:flex">
        {/* Kapsul Kecil Lokasi & Tanggal */}
        <div className="inline-flex items-center gap-1.5 rounded-md border border-[var(--line)]/60 bg-[var(--surface)]/80 px-2.5 py-0.5 text-[10px] font-medium text-[var(--ink)] backdrop-blur-md">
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
        <div className="flex items-center flex-wrap justify-end gap-x-2 gap-y-1 rounded-md border border-[var(--line)]/70 bg-[var(--surface)]/85 px-3 py-1.5 text-[var(--ink)] backdrop-blur-md min-[720px]:gap-3.5 min-[720px]:px-3.5 min-[720px]:py-2">
          {/* Suhu & Kondisi */}
          <div className="flex items-center gap-2">
            <WeatherIcon className="h-4 w-4 shrink-0 text-[var(--accent)] min-[720px]:h-5 min-[720px]:w-5" />
            <div className="flex items-baseline gap-1.5">
              <span className="text-base font-bold leading-none tracking-tight text-[var(--ink)] min-[720px]:text-xl">
                {weather ? `${weather.temp}°C` : "—°C"}
              </span>
              <span className="text-[11px] font-medium text-[var(--accent)] min-[720px]:text-xs">
                {weatherUnavailable ? "Cuaca belum diperbarui" : weather?.condition ?? "Memuat cuaca"}
              </span>
            </div>
          </div>

          {/* Divider */}
          <div className="hidden h-3.5 w-px bg-neutral-300/80 sm:block" />

          {/* Kelembapan & Angin */}
          <div className="flex items-center gap-2 text-[10px] font-medium text-[var(--muted)] min-[720px]:gap-2.5 min-[720px]:text-[11px]">
            <span className="flex items-center gap-0.5" title="Kelembapan Udara">
              <Droplets className="h-3 w-3 text-[var(--accent)]" />
              {weather?.humidity ?? "—"}%
            </span>
            <span className="flex items-center gap-0.5" title="Kecepatan Angin">
              <Wind className="h-3 w-3 text-[var(--muted)]" />
              {weather?.windSpeed ?? "—"} km/j
            </span>
          </div>
        </div>
      </div>
    </section>
  );
}
