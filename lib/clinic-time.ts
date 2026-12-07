/**
 * The clinic keeps one clock: Africa/Cairo.
 *
 * Instants are stored in MongoDB as real UTC dates (the driver writes them as
 * BSON dates). Everything a person reads - a slot label, a day tile, a
 * confirmation card, the reception sheet - is rendered through this module, so
 * "09:00" always means 09:00 at the clinic no matter what timezone the server
 * or the browser happens to be in. Vercel runs in UTC; a laptop in Cairo runs
 * in EET. Both produce the same labels.
 */
export const CLINIC_TZ = 'Africa/Cairo';

const partsOf = (d: Date) =>
  Object.fromEntries(
    new Intl.DateTimeFormat('en-GB', {
      timeZone: CLINIC_TZ,
      hour12: false,
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
    })
      .formatToParts(d)
      .map((p) => [p.type, p.value])
  ) as Record<string, string>;

/** How far ahead of UTC the clinic clock is at this instant, in milliseconds. */
function offsetMs(d: Date) {
  const p = partsOf(d);
  const asUtc = Date.UTC(+p.year, +p.month - 1, +p.day, +p.hour % 24, +p.minute, +p.second);
  return asUtc - Math.floor(d.getTime() / 1000) * 1000;
}

/** The clinic calendar day (YYYY-MM-DD) an instant falls on. */
export function clinicDayKey(d: Date = new Date()) {
  const p = partsOf(d);
  return `${p.year}-${p.month}-${p.day}`;
}

/** The UTC instant for a clinic wall-clock time, DST included. */
export function clinicInstant(dayKey: string, hhmm = '00:00') {
  const [y, m, d] = dayKey.split('-').map(Number);
  const [h, min] = hhmm.split(':').map(Number);
  const wall = Date.UTC(y, m - 1, d, h, min, 0, 0);
  // two passes so a slot inside a DST change settles on the right offset
  let t = wall - offsetMs(new Date(wall));
  t = wall - offsetMs(new Date(t));
  return new Date(t);
}

/** Move a clinic day key by whole days. */
export function addClinicDays(dayKey: string, n: number) {
  const [y, m, d] = dayKey.split('-').map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d));
  dt.setUTCDate(dt.getUTCDate() + n);
  return dt.toISOString().slice(0, 10);
}

/** Weekday of a clinic day key, 0 = Sunday. */
export function clinicWeekday(dayKey: string) {
  const [y, m, d] = dayKey.split('-').map(Number);
  return new Date(Date.UTC(y, m - 1, d)).getUTCDay();
}

export function formatClinicTime(d: Date | string) {
  return new Intl.DateTimeFormat('en-GB', {
    timeZone: CLINIC_TZ,
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  }).format(new Date(d));
}

export function formatClinicDate(d: Date | string, opts: Intl.DateTimeFormatOptions) {
  return new Intl.DateTimeFormat('en-GB', { timeZone: CLINIC_TZ, ...opts }).format(new Date(d));
}

/** The clinic clock time (HH:MM) of an instant. */
export function clinicClock(d: Date | string) {
  return formatClinicTime(d);
}
