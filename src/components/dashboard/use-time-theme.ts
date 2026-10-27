"use client";

import { useEffect } from "react";
import { timePeriodAt } from "./hero-image";

export function useTimeTheme() {
  useEffect(() => {
    const update = () => { document.documentElement.dataset.period = timePeriodAt(new Date()); };
    update();
    const interval = window.setInterval(update, 30000);
    document.addEventListener("visibilitychange", update);
    return () => {
      clearInterval(interval);
      document.removeEventListener("visibilitychange", update);
    };
  }, []);
}
