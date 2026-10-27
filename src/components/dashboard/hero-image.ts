export function heroImageAt(date: Date) {
  const hour = Number(new Intl.DateTimeFormat("en-GB", {
    hour: "2-digit",
    hourCycle: "h23",
    timeZone: "Asia/Jakarta",
  }).format(date));

  if (hour < 5 || hour >= 18) return "/greenhouse-hero-wide-malam.png";
  if (hour >= 15) return "/greenhouse-hero-wide-sore.png";
  return "/greenhouse-hero-wide-pagi.png";
}
