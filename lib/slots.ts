import { getDb } from '@/lib/db';
import type { Booking, WorkingHours } from '@/lib/types';
import { addClinicDays, clinicDayKey, clinicInstant, clinicWeekday } from '@/lib/clinic-time';

const pad = (n: number) => String(n).padStart(2, '0');

/** The clinic day an instant falls on (not the server's day). */
export function dayKey(d: Date) {
  return clinicDayKey(d);
}

/** The UTC instant for a clinic wall-clock time. */
export function atLocal(dateStr: string, hhmm: string) {
  return clinicInstant(dateStr, hhmm);
}

export function nextDays(count: number) {
  const today = clinicDayKey(new Date());
  const out: string[] = [];
  for (let i = 0; i < count; i++) out.push(addClinicDays(today, i));
  return out;
}

export type Slot = { time: string; startsAt: string; taken: boolean };

export async function slotsFor(staffId: string, dateStr: string): Promise<Slot[]> {
  const db = await getDb();
  const weekday = clinicWeekday(dateStr);
  const hours = (await db.collection<WorkingHours>('workingHours').findOne({
    staffId,
    weekday,
  })) as WorkingHours | null;
  if (!hours) return [];

  const [sh, sm] = hours.start.split(':').map(Number);
  const [eh, em] = hours.end.split(':').map(Number);
  const startMin = sh * 60 + sm;
  const endMin = eh * 60 + em;

  // the day's bounds are the clinic's midnight to midnight, in UTC instants
  const dayStart = atLocal(dateStr, '00:00');
  const dayEnd = atLocal(addClinicDays(dateStr, 1), '00:00');
  const booked = (await db
    .collection<Booking>('bookings')
    .find({ staffId, status: 'confirmed', startsAt: { $gte: dayStart, $lt: dayEnd } })
    .toArray()) as Booking[];
  const taken = new Set(booked.map((b) => b.startsAt.getTime()));

  const out: Slot[] = [];
  const now = Date.now();
  for (let m = startMin; m + hours.slotMinutes <= endMin; m += hours.slotMinutes) {
    const t = `${pad(Math.floor(m / 60))}:${pad(m % 60)}`;
    const startsAt = atLocal(dateStr, t);
    if (startsAt.getTime() < now) continue;
    out.push({ time: t, startsAt: startsAt.toISOString(), taken: taken.has(startsAt.getTime()) });
  }
  return out;
}
