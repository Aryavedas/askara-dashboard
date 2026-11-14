import { ChevronRight } from "lucide-react";

const activities = [
  { dot: "bg-[#72B82F]", title: "Telemetry diterima", detail: "4 sensor diperbarui", time: "5 dtk" },
  { dot: "bg-[#2F9988]", title: "Level air penuh", detail: "Valve masuk ditutup", time: "18 mnt" },
  { dot: "bg-[#A58108]", title: "TDS mendekati batas", detail: "Terendah 754 ppm", time: "2 jam" },
];

export function ActivityFeed() {
  return (
    <article className="overflow-hidden rounded-md border border-[var(--line)]/90 bg-[var(--surface)] min-[720px]:col-span-2">
      <div className="flex min-h-[58px] items-center justify-between gap-2.5 border-b border-[var(--line)] px-3.5 py-3"><div><h2 className="text-[13px] font-semibold tracking-[-0.015em]">Aktivitas</h2><p className="mt-1 text-[9px] text-[var(--ink)]">Pembaruan terbaru</p></div><button className="grid h-[30px] w-[30px] place-items-center rounded-md bg-[var(--positive-bg)] text-[var(--accent)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#2F9988]" aria-label="Lihat semua aktivitas"><ChevronRight className="h-[17px] w-[17px]" /></button></div>
      <div className="px-3.5 py-0.5">
        {activities.map(({ dot, title, detail, time }, index) => <div className={`grid grid-cols-[8px_1fr_auto] items-start gap-2.5 py-3 ${index < activities.length - 1 ? "border-b border-[var(--line)]" : ""}`} key={title}><i className={`mt-1 h-2 w-2 rounded-md ${dot}`} /><span><strong className="block text-[10px]">{title}</strong><small className="mt-[3px] block text-[9px] text-[var(--ink)]">{detail}</small></span><time className="text-[8px] text-[var(--ink)]">{time}</time></div>)}
      </div>
    </article>
  );
}
