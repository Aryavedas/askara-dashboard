import Image from "next/image";
import {
  BarChart3,
  CircleGauge,
  Cpu,
  Home,
  SlidersHorizontal,
  TriangleAlert,
} from "lucide-react";

// ==========================================
// DESKTOP SIDEBAR (Clean & Minimalist)
// ==========================================

interface NavItemProps {
  icon: typeof Home;
  label: string;
  isActive?: boolean;
  badge?: number;
}

function NavItem({ icon: Icon, label, isActive = false, badge }: NavItemProps) {
  return (
    <div className="group relative flex items-center justify-center">
      <button
        aria-label={label}
        className={`relative flex h-11 w-11 items-center justify-center rounded-xl transition-colors ${
          isActive
            ? "bg-[#2D5A3C] text-white"
            : "text-neutral-500 hover:bg-neutral-100 hover:text-neutral-900"
        }`}
      >
        <Icon className="h-[19px] w-[19px]" strokeWidth={isActive ? 2.2 : 1.8} />

        {badge && (
          <span className="absolute top-1.5 right-1.5 flex h-4 w-4 items-center justify-center rounded-full bg-amber-600 text-[9px] font-semibold text-white ring-2 ring-white">
            {badge}
          </span>
        )}
      </button>

      {/* Simple clean tooltip on hover */}
      <span className="pointer-events-none absolute left-full ml-3 z-40 hidden whitespace-nowrap rounded-md bg-neutral-900 px-2.5 py-1 text-xs font-medium text-white shadow-sm group-hover:block">
        {label}
      </span>
    </div>
  );
}

export function DesktopSidebar() {
  return (
    <aside
      className="fixed top-1/2 left-6 z-30 hidden -translate-y-1/2 flex-col items-center rounded-2xl border border-neutral-200 bg-white p-2.5 shadow-xs lg:flex"
      aria-label="Navigasi utama"
    >
      {/* Brand Logo */}
      <div className="mb-3 flex h-11 w-11 items-center justify-center rounded-xl border border-neutral-100 bg-neutral-50 p-2">
        <Image
          src="/demadaya-symbol.png"
          alt="DemaDaya"
          width={26}
          height={26}
          className="h-full w-auto object-contain"
          priority
        />
      </div>

      {/* Divider */}
      <div className="mb-3 h-px w-6 bg-neutral-200" />

      {/* Navigation */}
      <nav className="flex flex-col gap-1.5">
        <NavItem icon={Home} label="Beranda" isActive />
        <NavItem icon={Cpu} label="Perangkat" />
        <NavItem icon={BarChart3} label="Data" />
        <NavItem icon={SlidersHorizontal} label="Kontrol" />
        <NavItem icon={TriangleAlert} label="Alarm" badge={1} />
      </nav>
    </aside>
  );
}

// ==========================================
// MOBILE HEADER
// ==========================================

export function MobileHeader() {
  return (
    <header className="sticky top-2.5 z-20 mx-3.5 mt-2.5 flex h-15 items-center justify-between rounded-2xl border border-neutral-200 bg-white px-4 shadow-xs lg:hidden">
      <div className="flex items-center gap-3">
        <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-neutral-50 p-1.5">
          <Image
            className="h-full w-auto object-contain"
            src="/demadaya-symbol.png"
            alt="DemaDaya"
            width={32}
            height={32}
            priority
          />
        </span>
        <div>
          <strong className="block text-sm font-semibold leading-none tracking-tight text-neutral-900">
            Aksara
          </strong>
          <small className="mt-1 block text-[11px] text-neutral-500">
            Smart Farming
          </small>
        </div>
      </div>

      <span className="flex items-center gap-1.5 rounded-full border border-neutral-200 bg-neutral-50 px-2.5 py-1 text-[11px] font-medium text-[#2D5A3C]">
        <i className="h-1.5 w-1.5 rounded-full bg-[#3B8252]" />
        Online
      </span>
    </header>
  );
}

// ==========================================
// MOBILE NAVIGATION (BOTTOM BAR)
// ==========================================

function MobileNav({ icon: Icon, label }: { icon: typeof Cpu; label: string }) {
  return (
    <button className="flex flex-col items-center justify-center gap-1 text-[10px] font-medium text-neutral-500 transition-colors hover:text-neutral-900">
      <Icon className="h-[19px] w-[19px]" strokeWidth={1.8} />
      <span>{label}</span>
    </button>
  );
}

export function MobileNavigation() {
  return (
    <nav
      className="fixed right-0 bottom-0 left-0 z-30 grid h-16 grid-cols-5 border-t border-neutral-200 bg-white px-2 pt-1 pb-[max(4px,env(safe-area-inset-bottom))] lg:hidden"
      aria-label="Navigasi mobile"
    >
      <button className="relative flex flex-col items-center justify-center gap-1 text-[10px] font-semibold text-[#2D5A3C] before:absolute before:top-0 before:h-[2.5px] before:w-6 before:rounded-b-full before:bg-[#2D5A3C]">
        <Home className="h-[19px] w-[19px]" strokeWidth={2.2} />
        <span>Beranda</span>
      </button>

      <MobileNav icon={Cpu} label="Perangkat" />
      <MobileNav icon={CircleGauge} label="Data" />
      <MobileNav icon={SlidersHorizontal} label="Kontrol" />

      <button className="relative flex flex-col items-center justify-center gap-1 text-[10px] font-medium text-neutral-500 hover:text-neutral-900">
        <div className="relative">
          <TriangleAlert className="h-[19px] w-[19px]" strokeWidth={1.8} />
          <b className="absolute -top-1 -right-2 flex h-3.5 w-3.5 items-center justify-center rounded-full bg-amber-600 text-[8px] font-semibold text-white ring-1 ring-white">
            1
          </b>
        </div>
        <span>Alarm</span>
      </button>
    </nav>
  );
}