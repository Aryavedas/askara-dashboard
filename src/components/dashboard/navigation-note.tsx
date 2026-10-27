"use client";

import { X } from "lucide-react";
import { useEffect, useState } from "react";

export function NavigationNote({ message, onDismiss }: { message: string; onDismiss: () => void }) {
  const [visible, setVisible] = useState(true);
  useEffect(() => {
    const timeout = setTimeout(() => setVisible(false), 6000);
    return () => clearTimeout(timeout);
  }, []);
  useEffect(() => {
    if (visible) return;
    const timeout = setTimeout(onDismiss, 250);
    return () => clearTimeout(timeout);
  }, [visible, onDismiss]);

  return <aside className={`fixed right-3 top-[calc(3.5rem+env(safe-area-inset-top))] z-50 w-[calc(100%-1.5rem)] max-w-[340px] overflow-hidden rounded-[14px] border border-[#365C44] bg-[#234632] transition-[opacity,transform] duration-200 motion-reduce:animate-none motion-reduce:transition-none lg:right-6 lg:top-6 ${visible ? "animate-[note-enter_200ms_ease-out] opacity-100 translate-y-0" : "pointer-events-none -translate-y-2 opacity-0"}`} aria-label="Petunjuk navigasi">
    <div className="flex items-start gap-3 px-4 pt-3.5 pb-3"><p role="status" className="flex-1 text-[13px] leading-[1.6] text-white/95">{message}</p><button type="button" aria-label="Tutup petunjuk" onClick={() => setVisible(false)} className="-mr-1 -mt-1 flex h-7 w-7 shrink-0 items-center justify-center rounded-lg text-white/60 transition-colors hover:bg-white/10 hover:text-white focus-visible:outline-2 focus-visible:outline-white"><X className="h-4 w-4" /></button></div>
    <div aria-hidden="true" className="mx-4 mb-3 h-0.5 overflow-hidden rounded-full bg-white/10"><div className="h-full origin-left animate-[note-countdown_6s_linear_forwards] bg-[#A5C9A3] motion-reduce:animate-none" /></div>
  </aside>;
}
