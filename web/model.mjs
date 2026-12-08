export const iso = (v) =>
  v.slice(0, 4) +
  "-" +
  v.slice(4, 6) +
  "-" +
  v.slice(6, 8) +
  "T" +
  v.slice(8, 10) +
  ":" +
  v.slice(10, 12) +
  ":" +
  v.slice(12, 14);
export function eastern(s) {
  if (!s) return NaN;
  let label = s.length === 16 ? s + ":00" : s,
    fmt = new Intl.DateTimeFormat("sv-SE", {
      timeZone: "America/Toronto",
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
      hour: "2-digit",
      minute: "2-digit",
      second: "2-digit",
      hourCycle: "h23",
    }),
    matches = ["-04:00", "-05:00"]
      .map((off) => Date.parse(label + off))
      .filter(
        (t) => Number.isFinite(t) && fmt.format(t).replace(" ", "T") === label,
      );
  return matches.length === 1 ? matches[0] : NaN;
}
export function explicit(s) {
  return /^\d{4}-\d\d-\d\dT\d\d:\d\d(:\d\d)?(Z|[+-]\d\d:\d\d)$/.test(s) &&
    Number.isFinite(Date.parse(s)) &&
    new Date(s.slice(0, 10) + "T00:00Z").toISOString().slice(0, 10) ===
      s.slice(0, 10)
    ? Date.parse(s)
    : NaN;
}
export function difference(estimate, actual) {
  let m = Math.round((actual - estimate) / 60000);
  return !Number.isFinite(m)
    ? "Time unavailable"
    : m === 0
      ? "Within half a minute"
      : Math.abs(m) +
        " min " +
        (m > 0 ? "later" : "earlier") +
        " than estimated";
}
export function nearest(r, places) {
  let best = Infinity,
    place;
  for (let p of places) {
    let d =
      111 *
      Math.hypot(
        r.lat - p[1],
        (r.lon - p[2]) * Math.cos((r.lat * Math.PI) / 180),
      );
    if (d < best) {
      best = d;
      place = p;
    }
  }
  return { name: place[0], km: Math.round(best), id: place[3] };
}
