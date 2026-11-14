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

  return <aside className={`fixed right-3 top-[calc(3.5rem+env(safe-area-inset-top))] z-50 w-[calc(100%-1.5rem)] max-w-[340px] overflow-hidden rounded-md border border-[var(--line)] bg-[var(--surface)] transition-[opacity,transform] duration-200 motion-reduce:animate-none motion-reduce:transition-none lg:right-6 lg:top-6 ${visible ? "animate-[note-enter_200ms_ease-out] opacity-100 translate-y-0" : "pointer-events-none -translate-y-2 opacity-0"}`} aria-label="Petunjuk navigasi">
    <div className="flex items-start gap-3 px-4 pt-3.5 pb-3"><p role="status" className="flex-1 text-xs leading-[1.6] text-[var(--ink)]">{message}</p><button type="button" aria-label="Tutup petunjuk" onClick={() => setVisible(false)} className="-mr-1 -mt-1 flex h-11 w-11 shrink-0 items-center justify-center rounded-md text-[var(--muted)] transition-colors hover:bg-[var(--surface-soft)] hover:text-[var(--ink)] focus-visible:outline-2 focus-visible:outline-[var(--accent)]"><X className="h-4 w-4" /></button></div>
    <div aria-hidden="true" className="mx-4 mb-3 h-0.5 overflow-hidden rounded-md bg-[var(--surface-soft)]"><div className="h-full origin-left animate-[note-countdown_6s_linear_forwards] bg-[var(--accent)] motion-reduce:animate-none" /></div>
  </aside>;
}
