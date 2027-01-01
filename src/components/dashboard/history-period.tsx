import { useEffect, useMemo, useState } from "react";
import { CalendarDays } from "lucide-react";
import { supabase } from "./supabase";
import { parseSupabaseReading, type Reading } from "./telemetry-reading";
import { DAY, historyRange, periods, wibDate, type Period } from "./telemetry-history";

async function fetchPast(start: number, end: number, signal: AbortSignal) {
  async function page(offset: number) {
    const result = await supabase.from("sensor_readings")
      .select("recorded_at,ph,tds,temperature,water_full,ph_calibrated,tds_calibrated", offset ? {} : { count: "exact" })
      .eq("device_id", "esp32-01").gte("recorded_at", new Date(start).toISOString())
      .lt("recorded_at", new Date(end).toISOString()).order("recorded_at").order("minute")
      .range(offset, offset + 999).abortSignal(AbortSignal.any([signal, AbortSignal.timeout(20000)]));
    if (result.error) throw result.error;
    return result;
  }
  const first = await page(0);
  const rows = first.data;
  const size = rows.length;
  const total = first.count ?? size;
  while (size && rows.length < total) {
    const offsets = [0, 1, 2, 3].map(i => rows.length + i * size).filter(n => n < total);
    const batch = await Promise.all(offsets.map(page));
    for (const part of batch) {
      if (!part.data.length) throw Error("Arsip berubah");
      rows.push(...part.data);
    }
  }
  return rows.map(parseSupabaseReading).filter((p): p is Reading => p !== null);
}

export function useHistoryPeriod(history: Reading[]) {
  const [now, setNow] = useState(Date.now);
  const [period, select] = useState<Period>("today");
  const [from, setFrom] = useState(wibDate(now));
  const [to, setTo] = useState(wibDate(now));
  const [attempt, retry] = useState(0);
  const [past, setPast] = useState<{ key: string; data: Reading[] | null }>();
  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), 30000);
    return () => clearInterval(timer);
  }, []);
  const today = historyRange("today", now, "", "")!.start;
  const range = historyRange(period, now, from, to);
  const start = range?.start ?? today;
  const rolling = period === "hour" || period === "six";
  const end = rolling ? now + 1 : range?.end ?? today;
  const pastEnd = Math.min(end, today);
  const key = [start, pastEnd, attempt].join("/");
  useEffect(() => {
    if (start >= pastEnd) return;
    const controller = new AbortController();
    fetchPast(start, pastEnd, controller.signal).then(data => {
      if (!controller.signal.aborted) setPast({ key, data });
    }).catch(() => {
      if (!controller.signal.aborted) setPast({ key, data: null });
    });
    return () => controller.abort();
  }, [key, start, pastEnd]);

  const loading = start < pastEnd && past?.key !== key;
  const failed = start < pastEnd && !loading && !past?.data;
  const points = useMemo(() => {
    if (loading || failed || start === end) return [];
    const previous = start < today ? past?.data ?? [] : [];
    if (end <= today) return previous;
    return previous.concat(history.filter(p => {
      const time = Date.parse(p.timestamp);
      return time >= Math.max(today, start) && time < end;
    }));
  }, [loading, failed, start, end, today, past, history]);

  const field = "min-h-11 min-w-0 rounded-md border border-[var(--line)] bg-[var(--surface)] px-2 text-xs text-[var(--ink)] focus:outline-[var(--accent)]";
  const date = (ms: number) => new Date(ms).toLocaleDateString("id-ID", {timeZone:"Asia/Jakarta", day:"numeric", month:"short", year:"numeric"});
  const label = wibDate(start) === wibDate(end-1) ? date(start) : date(start) + " – " + date(end-1);
  const filter = <div className="space-y-2 text-xs">
    <div className="flex flex-wrap items-center justify-between gap-2">
      <label className="flex items-center gap-2 font-medium text-[var(--accent)]">
        <CalendarDays size={16} aria-hidden />Periode
        <select aria-label="Periode" className={field} value={period} onChange={e => select(e.target.value as Period)}>
          {Object.entries(periods).map(([id, text]) => <option key={id} value={id}>{text}</option>)}
        </select>
      </label>
      {range && <span className="text-[var(--muted)]">{label} WIB</span>}
    </div>
    {period === "custom" && <div className="grid grid-cols-2 gap-2">
      <label className="grid min-w-0 gap-1">Dari<input className={field + " w-full"} type="date" value={from} max={wibDate(now)} onChange={e => setFrom(e.target.value)}/></label>
      <label className="grid min-w-0 gap-1">Sampai<input className={field + " w-full"} type="date" value={to} min={from} max={wibDate(now)} onChange={e => setTo(e.target.value)}/></label>
    </div>}
    <div role="status" className="text-[var(--muted)]">
      {!range ? "Lengkapi tanggal secara berurutan hingga hari ini." : loading ? "Memuat riwayat…" : failed ?
        <>Riwayat gagal dimuat. <button className="font-medium text-[var(--accent)]" onClick={() => retry(n => n+1)}>Coba lagi</button></> :
        points.length ? points.length.toLocaleString("id-ID") + " rekaman" : "Tidak ada rekaman pada periode ini."}
    </div>
  </div>;
  return { filter, points, start, end, short: rolling, multi: end-start > DAY, ready: !!range && !loading && !failed, id: [period,from,to].join("/") };
}
