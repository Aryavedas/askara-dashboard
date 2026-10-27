import { LogIn, LogOut, Power } from "lucide-react";
import { dosingOutputs } from "./data";

type ManualControlsProps = {
  activeOutput: string | null;
  onRun: (id: string) => void;
};

export function ManualControls({ activeOutput, onRun }: ManualControlsProps) {
  return (
    <article className="overflow-hidden rounded-[20px] border border-[#D8E2D5]/90 bg-white">
      <div className="flex min-h-[58px] items-center justify-between gap-2.5 border-b border-[#DCE8D9] px-3.5 py-3"><div><h2 className="text-[13px] font-semibold tracking-[-0.015em]">Kontrol manual</h2><p className="mt-1 text-[9px] text-[#29443A]">Satu output aktif selama 2 detik</p></div><span className="rounded-lg bg-[#F6EDBF] px-2 py-[5px] text-[9px] font-bold text-[#6F5A03]">Simulasi</span></div>
      <div className="grid grid-cols-2">
        {dosingOutputs.map(({ id, label, pin, icon: OutputIcon }, index) => {
          const active = activeOutput === id;
          return <button key={id} disabled={Boolean(activeOutput)} className={`grid min-h-[68px] grid-cols-[30px_1fr_20px] items-center gap-2.5 border-b border-[#DCE8D9] bg-[#FFFDF7] px-[13px] py-2.5 text-left ${index % 2 === 0 ? "border-r" : ""} ${active ? "bg-[#E7F4DF]" : "disabled:cursor-not-allowed disabled:opacity-50"}`} onClick={() => onRun(id)}><i className="grid h-[30px] w-[30px] place-items-center rounded-[10px_10px_10px_3px] bg-[#E7F3EA] text-[#2F9988]"><OutputIcon className="h-4 w-4" /></i><span><strong className="block text-[10px]">{label}</strong><small className="mt-[3px] block text-[8px] text-[#29443A]">Relay {pin}</small></span><Power className={`h-[17px] w-[17px] ${active ? "text-[#4B8438]" : "text-[#A9C2AC]"}`} /></button>;
        })}
      </div>
      <div className="grid grid-cols-2 gap-2 bg-[#F3F7EA] p-[11px]">
        <button disabled={Boolean(activeOutput)} className="flex min-h-10 items-center gap-2.5 rounded-lg border border-[#BBD1B5] bg-[#FFFDF2] px-[11px] py-[7px] text-left disabled:cursor-not-allowed disabled:opacity-50" onClick={() => onRun("valve-in")}><LogIn className="h-[17px] w-[17px] text-[#2F9988]" /><span className="block text-[9px] font-bold">Valve masuk<small className="mt-0.5 block text-[8px] font-medium text-[#29443A]">IN1</small></span></button>
        <button disabled={Boolean(activeOutput)} className="flex min-h-10 items-center gap-2.5 rounded-lg border border-[#BBD1B5] bg-[#FFFDF2] px-[11px] py-[7px] text-left disabled:cursor-not-allowed disabled:opacity-50" onClick={() => onRun("valve-out")}><LogOut className="h-[17px] w-[17px] text-[#2F9988]" /><span className="block text-[9px] font-bold">Valve keluar<small className="mt-0.5 block text-[8px] font-medium text-[#29443A]">IN2</small></span></button>
      </div>
    </article>
  );
}
