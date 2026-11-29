const DAYS = ["Fri", "Sat", "Sun", "Mon"];

/** Minutes since Friday 00:00. day 0 = Fri, 1 = Sat, 2 = Sun. */
export function t(day: number, hour: number, minute = 0): number {
  return day * 1440 + hour * 60 + minute;
}

export function clock(min: number): string {
  const m = ((min % 1440) + 1440) % 1440;
  const h24 = Math.floor(m / 60);
  const mm = m % 60;
  const ap = h24 < 12 ? "AM" : "PM";
  const h = h24 % 12 === 0 ? 12 : h24 % 12;
  return `${h}:${mm.toString().padStart(2, "0")} ${ap}`;
}

export function dayName(min: number): string {
  return DAYS[Math.floor(min / 1440)] ?? "Mon";
}

export function stamp(min: number): string {
  return `${dayName(min)} ${clock(min)}`;
}

export function duration(mins: number): string {
  const h = Math.floor(mins / 60);
  const m = mins % 60;
  if (h === 0) return `${m} min`;
  return m === 0 ? `${h} h` : `${h} h ${m} min`;
}

export function mmss(seconds: number): string {
  const s = Math.max(0, Math.ceil(seconds));
  return `${Math.floor(s / 60)}:${(s % 60).toString().padStart(2, "0")}`;
}
