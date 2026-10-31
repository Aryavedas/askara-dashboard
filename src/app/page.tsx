"use client";

import { useCallback, useEffect, useState } from "react";
import { DashboardFooter } from "@/components/dashboard/dashboard-footer";
import { DashboardHero } from "@/components/dashboard/dashboard-hero";
import { DashboardMetrics } from "@/components/dashboard/dashboard-metrics";
import { DesktopSidebar, MobileHeader, MobileNavigation, type DashboardTab } from "@/components/dashboard/dashboard-navigation";
import { DevicesPanel } from "@/components/dashboard/devices-panel";
import { TelemetryPanel } from "@/components/dashboard/telemetry-panel";
import { useTimeTheme } from "@/components/dashboard/use-time-theme";
import { useTelemetry } from "@/components/dashboard/use-telemetry";
import { ManualControls } from "@/components/dashboard/manual-controls";
import { TdsChart } from "@/components/dashboard/tds-chart";
import { NavigationNote } from "@/components/dashboard/navigation-note";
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
  const telemetry = useTelemetry();
  function navigate(tab: DashboardTab) {
    setDestination(null);
    setActiveTab(tab);
    requestAnimationFrame(() => {
      window.scrollTo({ top: 0, behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "instant" : "smooth" });
    });
  }

  return (
    <div className="relative isolate min-h-screen bg-[var(--page)] pb-[calc(11.5rem+env(safe-area-inset-bottom))] lg:pb-0">
      <DesktopSidebar activeTab={activeTab} onNavigate={navigate} />
      <MobileHeader />
      {destination && <NavigationNote key={noteId} message={destination.message} onDismiss={dismissNote} />}
      <main className="mx-auto w-full max-w-[1200px] px-2.5 pt-2.5 pb-3 min-[720px]:px-[22px] min-[720px]:pt-6 min-[720px]:pb-[38px] lg:w-[calc(100%-200px)] lg:max-w-[1080px]">

        <DashboardHero />
        <p role="status" className="mb-2 text-[11px] text-[var(--muted)]">{telemetry.error ?? (telemetry.connected ? "ESP32 terhubung · data langsung" : telemetry.reading ? "ESP32 belum mengirim data terbaru · menampilkan data terakhir" : "Menunggu data ESP32 melalui MQTT")}</p>
        <div key={activeTab} className="tab-panel-enter">
          {activeTab === "devices" && <DevicesPanel {...telemetry} onNavigate={smartNavigate} highlighted={destination?.target} />}
          {activeTab === "data" && <TelemetryPanel {...telemetry} history={telemetry.liveHistory} onNavigate={smartNavigate} />}
          {activeTab === "home" && <>
          <DashboardMetrics reading={telemetry.reading} onNavigate={smartNavigate} />
          <section className="grid gap-2 min-[720px]:gap-2.5 min-[720px]:grid-cols-[minmax(0,1.618fr)_minmax(270px,1fr)]">
            <TdsChart readings={telemetry.history} />
            <ManualControls highlighted={destination?.target} activeOutput={telemetry.controlsConnected ? telemetry.deviceState?.activeOutput ?? null : null} pendingOutput={telemetry.pendingOutput} connected={telemetry.controlsConnected} autoFillEnabled={telemetry.deviceState?.autoFillEnabled ?? false} controlMessage={telemetry.controlMessage} onRun={telemetry.sendCommand} />
            {/* <ActivityFeed /> */}
          </section>
          </>}
        </div>
      </main>
      <DashboardFooter />
      <MobileNavigation activeTab={activeTab} onNavigate={navigate} />
    </div>
  );
}
