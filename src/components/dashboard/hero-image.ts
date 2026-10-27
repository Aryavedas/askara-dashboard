export function timePeriodAt(date: Date) {
  const hour = Number(new Intl.DateTimeFormat("en-GB", {
    hour: "2-digit", hourCycle: "h23", timeZone: "Asia/Jakarta",
  }).format(date));
  if (hour < 5 || hour >= 18) return "night";
  if (hour >= 15) return "evening";
  if (hour >= 10) return "day";
  return "morning";
}

export function heroImageAt(date: Date) {
  const period = timePeriodAt(date);
  if (period === "night") return "/greenhouse-hero-wide-malam.png";
  if (period === "evening") return "/greenhouse-hero-wide-sore.png";
  return "/greenhouse-hero-wide-pagi.png";
}
