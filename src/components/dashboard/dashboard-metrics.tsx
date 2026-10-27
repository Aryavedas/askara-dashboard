import { metrics } from "./data";

export function DashboardMetrics() {
  return (
    <section className="mb-2.5 grid grid-cols-2 gap-2.5 min-[720px]:grid-cols-4" aria-label="Data sensor utama">
      {metrics.map(({ label, value, unit, target, icon: MetricIcon }) => (
        <article className="min-h-[124px] rounded-[20px] border border-[#D8E2D5]/90 bg-white p-3.5 lg:min-h-[132px]" key={label}>
          <div className="flex items-center justify-between text-[10px] font-semibold text-[#29443A]"><span>{label}</span><i className="grid h-[30px] w-[30px] place-items-center rounded-[10px_10px_10px_3px] border border-[#6E9274]/20 bg-white/60 text-[#2F9988]"><MetricIcon className="h-[17px] w-[17px]" /></i></div>
          <strong className="mt-3.5 block text-[27px] leading-none font-bold tracking-[-0.045em] text-[#315F40]">{value}<small className="ml-1 text-[10px] font-semibold tracking-normal text-[#29443A]">{unit}</small></strong>
          {target && <p className="mt-2 text-[9px] text-[#29443A]">{target}</p>}
        </article>
      ))}
    </section>
  );
}
