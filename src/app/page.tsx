"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { flushSync } from "react-dom";
import { Sprout } from "lucide-react";
import { DashboardFooter } from "@/components/dashboard/dashboard-footer";
import { DashboardHero } from "@/components/dashboard/dashboard-hero";
import { DashboardMetrics } from "@/components/dashboard/dashboard-metrics";
import { DesktopSidebar, MobileHeader, MobileNavigation, type DashboardTab } from "@/components/dashboard/dashboard-navigation";
import { DevicesPanel } from "@/components/dashboard/devices-panel";
import { TelemetryPanel } from "@/components/dashboard/telemetry-panel";
import { useTimeTheme } from "@/components/dashboard/use-time-theme";
import { useTelemetry } from "@/components/dashboard/use-telemetry";
import { ControlAccess } from "@/components/dashboard/control-access";
import { WifiSettingsDialog } from "@/components/dashboard/wifi-settings-dialog";
import { ManualControls } from "@/components/dashboard/manual-controls";
import { TdsChart } from "@/components/dashboard/tds-chart";
import { NavigationNote } from "@/components/dashboard/navigation-note";
import { PlantsPanel } from "@/components/dashboard/plants-panel";
import { activePlant, LEGACY_TARGETS, type PlantProfile } from "@/lib/plant-settings";
import type { SmartDestination } from "@/components/dashboard/smart-navigation";

export default function HomePage() {
  useTimeTheme();
  const [destination, setDestination] = useState<SmartDestination | null>(null);
  const [noteId, setNoteId] = useState(0);
  const dismissNote = useCallback(() => setDestination(null), []);
  function smartNavigate(next: SmartDestination) {
    setNoteId(previous => previous + 1);
    setActiveTab(next.tab);
    setDestination({ ...next });
  }
  useEffect(() => {
    if (!destination) return;
    const frame = requestAnimationFrame(() => {
      const element = document.getElementById(destination.target);
      element?.scrollIntoView({ behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "instant" : "smooth", block: "center" });
      element?.focus({ preventScroll: true });
    });
    return () => cancelAnimationFrame(frame);
  }, [destination]);
  const [activeTab, setActiveTab] = useState<DashboardTab>("home");
  const [operatorCode, setOperatorCode] = useState("");
  const [controlAccessOpen, setControlAccessOpen] = useState(false);
  const [wifiSettingsOpen, setWifiSettingsOpen] = useState(false);
  const openControlAccess = useCallback(() => setControlAccessOpen(true), []);
  const openWifiSettings = useCallback(() => setWifiSettingsOpen(true), []);
  const closeWifiSettings = useCallback(() => setWifiSettingsOpen(false), []);
  const contentRef = useRef<HTMLDivElement>(null);
  const telemetry = useTelemetry();
  const plant = activePlant(telemetry.deviceState?.plants);
  const profile = plant ?? LEGACY_TARGETS;
  function changeControlMode(mode: PlantProfile["mode"]) {
    if (!operatorCode) { openControlAccess(); return; }
    const state = telemetry.deviceState?.plants;
    if (!plant || !state || !telemetry.controlsConnected || telemetry.pendingOutput || telemetry.deviceState?.calibrationActive) return;
    const flags = mode === "automatic" ? { autoFill: true, autoPh: true, autoTds: true } : { autoFill: plant.autoFill, autoPh: plant.autoPh, autoTds: plant.autoTds };
    telemetry.sendCommand(mode === "automatic" ? "mode-auto" : "mode-manual", operatorCode, { revision: state.revision, profile: { ...plant, ...flags, mode } });
  }
  function navigate(tab: DashboardTab) {
    if (tab === activeTab) return;
    setDestination(null);
    flushSync(() => setActiveTab(tab));
    if (!window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      contentRef.current?.getAnimations().forEach(animation => animation.cancel());
      contentRef.current?.animate([{ opacity: 0.65, transform: "translateY(4px)" }, { opacity: 1, transform: "translateY(0)" }], { duration: 180, easing: "ease-out" });
    }
    requestAnimationFrame(() => {
      window.scrollTo({ top: 0, behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "instant" : "smooth" });
    });
  }

  return (
    <div className="relative isolate min-h-screen bg-[var(--page)] pb-[calc(11.5rem+env(safe-area-inset-bottom))] lg:pb-0">
      <a href="#dashboard-content" className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:rounded-md focus:bg-[var(--surface)] focus:p-3">Langsung ke konten</a>
      <DesktopSidebar activeTab={activeTab} onNavigate={navigate} />
      <MobileHeader />
      {destination && <NavigationNote key={noteId} message={destination.message} onDismiss={dismissNote} />}
      <main className="mx-auto w-full max-w-[1200px] px-2.5 pt-2.5 pb-3 min-[720px]:px-[22px] min-[720px]:pt-6 min-[720px]:pb-[38px] lg:w-[calc(100%-200px)] lg:max-w-[1080px]">

        <DashboardHero connected={telemetry.connected} timestamp={telemetry.reading?.timestamp} onOpenWifi={openWifiSettings} />
        {telemetry.error && <p role="status" className="mb-3 rounded-md border border-[var(--line)] bg-[var(--warning-bg)] px-3 py-2 text-xs leading-relaxed text-[var(--warning-ink)]">{telemetry.error}</p>}
        {telemetry.controlsConnected && telemetry.deviceState?.calibrationActive && <p role="status" className="mb-3 rounded-md bg-[var(--warning-bg)] px-3 py-2 text-xs leading-relaxed text-[var(--warning-ink)]">Kalibrasi aktif. Pembacaan berasal dari larutan standar; pompa dan pengisian dikunci. Selesaikan melalui Perangkat.</p>}
        <div ref={contentRef} id="dashboard-content" tabIndex={-1} className="scroll-mt-16 focus:outline-none">
          <div className="mb-3 flex items-end justify-between gap-3"><div><h1 className="text-base font-semibold tracking-tight text-[var(--ink)] sm:text-xl">{activeTab === "home" ? "Ringkasan tandon" : activeTab === "devices" ? "Perangkat" : activeTab === "plants" ? "Tanaman" : "Data sensor"}</h1><p className="mt-1 text-[11px] text-[var(--muted)] sm:text-xs">{activeTab === "home" ? "Kondisi air dan kendali dalam satu tempat" : activeTab === "devices" ? "Sensor dan pengendali yang terpasang" : activeTab === "plants" ? "Profil tanaman dan target air" : "Pantau perubahan pembacaan secara langsung"}</p></div>{plant && <button type="button" onClick={() => navigate("plants")} className="flex min-h-11 max-w-[45%] items-center gap-1.5 text-right text-[10px] text-[var(--accent)] sm:text-xs"><Sprout aria-hidden="true" className="h-3.5 w-3.5 shrink-0" /><span className="min-w-0"><strong className="block truncate font-medium">{plant.name}</strong><span className="mt-0.5 block text-[var(--muted)]">Profil aktif</span></span></button>}</div>
          <div hidden={activeTab !== "plants"}><PlantsPanel {...telemetry} operatorCode={operatorCode} onRequestAccess={openControlAccess} /></div>
          {activeTab === "devices" && <DevicesPanel operatorCode={operatorCode} onRequestAccess={openControlAccess} {...telemetry} highlighted={destination?.target} />}
          {activeTab === "data" && <TelemetryPanel profile={profile} {...telemetry} history={telemetry.liveHistory} onNavigate={smartNavigate} />}
          <div hidden={activeTab !== "home"}>
          <DashboardMetrics profile={profile} reading={telemetry.reading} connected={telemetry.connected} onNavigate={smartNavigate} />
          <section className="grid items-start gap-3 min-[1100px]:grid-cols-[minmax(0,1.3fr)_minmax(340px,1fr)] min-[1100px]:gap-0 min-[1100px]:overflow-hidden min-[1100px]:rounded-md min-[1100px]:border min-[1100px]:border-[var(--line)] min-[1100px]:bg-[var(--surface)]">
            <TdsChart profile={profile} readings={telemetry.history} />
            <ManualControls operatorCode={operatorCode} onRequestAccess={openControlAccess} plants={telemetry.deviceState?.plants} calibrationActive={telemetry.deviceState?.calibrationActive} highlighted={destination?.target} activeOutput={telemetry.controlsConnected ? telemetry.deviceState?.activeOutput ?? null : null} activeOutputs={telemetry.controlsConnected ? telemetry.deviceState?.activeOutputs : undefined} pendingOutput={telemetry.pendingOutput} connected={telemetry.controlsConnected} controlMessage={telemetry.controlMessage} onRun={telemetry.sendCommand} />
            {/* <ActivityFeed /> */}
          </section>
          </div>
        </div>
      </main>
      {controlAccessOpen && <ControlAccess code={operatorCode} onCode={setOperatorCode} connected={telemetry.controlsConnected} busy={Boolean(telemetry.pendingOutput) || Boolean(telemetry.deviceState?.calibrationActive) || Boolean(telemetry.deviceState?.activeOutput)} profile={plant} plants={telemetry.deviceState?.plants} message={telemetry.deviceState?.calibrationActive ? "Kalibrasi aktif." : telemetry.controlMessage} onStop={() => telemetry.sendCommand("stop", operatorCode)} onToggleAutomatic={enabled => changeControlMode(enabled ? "automatic" : "manual")} onClose={() => setControlAccessOpen(false)} />}
      {wifiSettingsOpen && <WifiSettingsDialog connected={telemetry.controlsConnected} operatorCode={operatorCode} pendingOutput={telemetry.pendingOutput} controlMessage={telemetry.controlMessage} onRun={telemetry.sendCommand} onRequestAccess={openControlAccess} onClose={closeWifiSettings} />}
      <DashboardFooter />
      <MobileNavigation activeTab={activeTab} onNavigate={navigate} />
    </div>
  );
}
