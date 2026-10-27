"use client";

import { useState } from "react";
import { ActivityFeed } from "@/components/dashboard/activity-feed";
import { DashboardFooter } from "@/components/dashboard/dashboard-footer";
import { DashboardHero } from "@/components/dashboard/dashboard-hero";
import { DashboardMetrics } from "@/components/dashboard/dashboard-metrics";
import { DesktopSidebar, MobileHeader, MobileNavigation } from "@/components/dashboard/dashboard-navigation";
import { ManualControls } from "@/components/dashboard/manual-controls";
import { TdsChart } from "@/components/dashboard/tds-chart";

export default function HomePage() {
  const [activeOutput, setActiveOutput] = useState<string | null>(null);

  function runOutput(id: string) {
    if (activeOutput) return;
    setActiveOutput(id);
    window.setTimeout(() => setActiveOutput(null), 2000);
  }

  return (
    <div className="min-h-screen bg-[#F1F8F4]">
      <DesktopSidebar />
      <MobileHeader />
      <main className="mx-auto w-full max-w-[1200px] px-[14px] pt-[14px] pb-7 min-[720px]:px-[22px] min-[720px]:pt-6 min-[720px]:pb-[38px] lg:w-[calc(100%-200px)] lg:max-w-[1080px]">
        <DashboardHero />
        <DashboardMetrics />
        <section className="grid gap-2.5 min-[720px]:grid-cols-[minmax(0,1.618fr)_minmax(270px,1fr)]">
          <TdsChart />
          <ManualControls activeOutput={activeOutput} onRun={runOutput} />
          <ActivityFeed />
        </section>
      </main>
      <DashboardFooter />
      <MobileNavigation />
    </div>
  );
}
