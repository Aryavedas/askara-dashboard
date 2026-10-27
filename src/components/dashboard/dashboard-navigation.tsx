"use client";

import Image from "next/image";
import { BarChart3, Cpu, Home } from "lucide-react";

export type DashboardTab = "home" | "devices" | "data";
type NavigationProps = { activeTab: DashboardTab; onNavigate: (tab: DashboardTab) => void };
const items = [
  { id: "home", label: "Beranda", icon: Home },
  { id: "devices", label: "Perangkat", icon: Cpu },
  { id: "data", label: "Data", icon: BarChart3 },
] as const;

export function DesktopSidebar({ activeTab, onNavigate }: NavigationProps) {
  return <aside className="fixed top-1/2 left-6 z-30 hidden -translate-y-1/2 rounded-full border border-[var(--line)] bg-[var(--surface)] p-2.5 lg:block" aria-label="Navigasi utama"><nav className="flex flex-col gap-2">{items.map(({ id, label, icon: Icon }) => <button key={id} onClick={() => onNavigate(id)} aria-label={label} aria-current={activeTab === id ? "page" : undefined} title={label} className={`flex h-11 w-11 items-center justify-center rounded-full transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent)] ${activeTab === id ? "bg-[#2D5A3C] text-white" : "text-[var(--muted)] hover:bg-[var(--surface-soft)]"}`}><Icon className="h-5 w-5" /></button>)}</nav></aside>;
}

export function MobileHeader() {
  return <header className="sticky top-0 z-20 flex h-11 items-center gap-2 border-b border-[var(--line)] bg-[var(--surface)]/95 px-4 backdrop-blur-sm lg:hidden"><Image className="h-5 w-auto" src="/demadaya-symbol.png" alt="DemaDaya" width={20} height={20} /><strong className="text-sm text-[var(--ink)]">Aksara</strong><span className="text-[11px] text-[var(--muted)]">Smart Farming</span></header>;
}

export function MobileNavigation({ activeTab, onNavigate }: NavigationProps) {
  return <nav className="fixed inset-x-0 bottom-0 z-30 grid h-[calc(3.5rem+env(safe-area-inset-bottom))] grid-cols-3 border-t border-[var(--line)] bg-[var(--surface)] pb-[env(safe-area-inset-bottom)] lg:hidden" aria-label="Navigasi mobile">{items.map(({ id, label, icon: Icon }) => <button key={id} onClick={() => onNavigate(id)} aria-current={activeTab === id ? "page" : undefined} className={`flex flex-col items-center justify-center gap-1 text-[10px] transition-colors ${activeTab === id ? "font-semibold text-[var(--accent)]" : "text-[var(--muted)]"}`}><Icon className="h-5 w-5" /><span>{label}</span></button>)}</nav>;
}
