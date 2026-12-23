export const MOSCOW_TIME_ZONE = "Europe/Moscow";
const dayFormatter = new Intl.DateTimeFormat("en-CA", {
  timeZone: MOSCOW_TIME_ZONE,
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
});

export function moscowDay(date = new Date()): string {
  const parts = dayFormatter.formatToParts(date);
  const part = (type: string) => parts.find((p) => p.type === type)!.value;
  return `${part("year")}-${part("month")}-${part("day")}`;
}

export function nextMoscowMidnight(date = new Date()): number {
  // Moscow is UTC+03:00, without daylight saving time.
  return Date.parse(`${moscowDay(date)}T00:00:00+03:00`) + 86_400_000;
}

export function secondsUntilMidnight(date = new Date()): number {
  return Math.max(
    0,
    Math.ceil((nextMoscowMidnight(date) - date.getTime()) / 1000),
  );
}

export function formatCountdown(seconds: number): string {
  return [
    Math.floor(seconds / 3600),
    Math.floor(seconds / 60) % 60,
    seconds % 60,
  ]
    .map((n) => String(n).padStart(2, "0"))
    .join(" : ");
}

export function formatDay(day: string): string {
  return new Intl.DateTimeFormat("ru-RU", {
    day: "numeric",
    month: "long",
    year: "numeric",
    timeZone: MOSCOW_TIME_ZONE,
  }).format(new Date(`${day}T12:00:00+03:00`));
}
