"use client";

import Image from "next/image";
import { BarChart3, Cpu, Home, Sprout } from "lucide-react";
import type { CSSProperties } from "react";

export type DashboardTab = "home" | "devices" | "data" | "plants";
type NavigationProps = { activeTab: DashboardTab; onNavigate: (tab: DashboardTab) => void };
const items = [
  { id: "home", label: "Beranda", icon: Home },
  { id: "devices", label: "Perangkat", icon: Cpu },
  { id: "data", label: "Data", icon: BarChart3 },
  { id: "plants", label: "Tanaman", icon: Sprout },
] as const;

const tabIndex = (tab: DashboardTab) => items.findIndex(item => item.id === tab);

export function DesktopSidebar({ activeTab, onNavigate }: NavigationProps) {
  return <aside className="fixed top-1/2 left-4 z-30 hidden -translate-y-1/2 rounded-md border border-[var(--line)] bg-[var(--surface)] p-2 lg:block" aria-label="Navigasi utama"><nav className="relative flex flex-col gap-2" style={{ "--nav-index": tabIndex(activeTab) } as CSSProperties}><span aria-hidden="true" className="pointer-events-none absolute left-0 top-0 h-14 w-14 rounded-md bg-[var(--accent)] transition-transform duration-300 ease-out motion-reduce:transition-none" style={{ transform: "translateY(calc(var(--nav-index) * 64px))" }} />{items.map(({ id, label, icon: Icon }) => <button key={id} onClick={() => onNavigate(id)} aria-current={activeTab === id ? "page" : undefined} className={`relative z-[1] flex h-14 w-14 flex-col items-center justify-center gap-1 rounded-md transition-colors duration-300 ease-out motion-reduce:transition-none ${activeTab === id ? "text-[var(--on-accent)]" : "text-[var(--muted)] hover:bg-[var(--surface-soft)]"}`}><Icon aria-hidden="true" className="h-[18px] w-[18px]" /><span className="text-[9px] font-medium">{label}</span></button>)}</nav></aside>;
}

export function MobileHeader() {
  return <header className="sticky top-0 z-20 flex h-11 items-center gap-2 border-b border-[var(--line)] bg-[var(--surface)]/95 px-4 backdrop-blur-sm lg:hidden"><Image className="h-5 w-auto" src="/demadaya-symbol.png" alt="DemaDaya" width={20} height={20} /><strong className="text-sm text-[var(--ink)]">Aksara</strong><span className="text-[11px] text-[var(--muted)]">Smart Farming</span></header>;
}

export function MobileNavigation({ activeTab, onNavigate }: NavigationProps) {
  return <nav className="fixed inset-x-0 bottom-0 z-30 block h-[calc(3.5rem+env(safe-area-inset-bottom))] border-t border-[var(--line)] bg-[var(--surface)] pb-[env(safe-area-inset-bottom)] lg:hidden" aria-label="Navigasi mobile"><div className="relative grid h-full grid-cols-4" style={{ "--nav-index": tabIndex(activeTab) } as CSSProperties}><span aria-hidden="true" className="pointer-events-none absolute inset-y-1 left-0 w-1/4 rounded-md border-x-4 border-[var(--surface)] bg-[var(--surface-soft)] transition-transform duration-300 ease-out motion-reduce:transition-none" style={{ transform: "translateX(calc(var(--nav-index) * 100%))" }} />{items.map(({ id, label, icon: Icon }) => <button key={id} onClick={() => onNavigate(id)} aria-current={activeTab === id ? "page" : undefined} className={`relative z-[1] flex flex-col items-center justify-center gap-1 text-[10px] transition-colors duration-300 ease-out motion-reduce:transition-none ${activeTab === id ? "font-semibold text-[var(--accent)]" : "text-[var(--muted)]"}`}><Icon className="h-5 w-5" /><span>{label}</span></button>)}</div></nav>;
}
