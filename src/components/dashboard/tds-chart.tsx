import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { chartData } from "./data";

export function TdsChart() {
  return (
    <article className="overflow-hidden rounded-[20px] border border-[#D8E2D5]/90 bg-white">
      <div className="flex min-h-[58px] items-center justify-between gap-2.5 border-b border-[#DCE8D9] px-3.5 py-3"><div><h2 className="text-[13px] font-semibold tracking-[-0.015em]">TDS hari ini</h2><p className="mt-1 text-[9px] text-[#29443A]">Pembacaan setiap 4 jam</p></div><span className="rounded-lg bg-[#EAF3DD] px-2 py-[5px] text-[9px] font-bold text-[#315F40]">24 jam</span></div>
      <div className="h-[245px] w-full px-2.5 pt-4 pb-2.5 min-[720px]:h-[275px]">
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={chartData} margin={{ top: 8, right: 2, left: -26, bottom: 0 }}>
            <CartesianGrid stroke="#DFEBDD" vertical={false} />
            <XAxis dataKey="time" axisLine={false} tickLine={false} tick={{ fill: "#6E8175", fontSize: 11 }} />
            <YAxis domain={[700, 900]} axisLine={false} tickLine={false} tick={{ fill: "#6E8175", fontSize: 11 }} />
            <Tooltip cursor={{ fill: "#EEF5DF" }} contentStyle={{ border: "1px solid #AEC8A6", borderRadius: 10, fontSize: 12 }} />
            <Bar dataKey="tds" name="TDS" fill="#5FAF3C" radius={[6, 6, 2, 2]} maxBarSize={42} />
          </BarChart>
        </ResponsiveContainer>
      </div>
    </article>
  );
}
