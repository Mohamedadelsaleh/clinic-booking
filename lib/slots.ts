import { getDb } from '@/lib/db';
import type { Booking, WorkingHours } from '@/lib/types';

const pad = (n: number) => String(n).padStart(2, '0');

export function dayKey(d: Date) {
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

export function atLocal(dateStr: string, hhmm: string) {
  const [y, m, d] = dateStr.split('-').map(Number);
  const [h, min] = hhmm.split(':').map(Number);
  return new Date(y, m - 1, d, h, min, 0, 0);
}

export function nextDays(count: number) {
  const out: string[] = [];
  const now = new Date();
  for (let i = 0; i < count; i++) {
    const d = new Date(now.getFullYear(), now.getMonth(), now.getDate() + i);
    out.push(dayKey(d));
  }
  return out;
}

export type Slot = { time: string; startsAt: string; taken: boolean };

export async function slotsFor(staffId: string, dateStr: string): Promise<Slot[]> {
  const db = await getDb();
  const day = atLocal(dateStr, '00:00');
  const hours = (await db.collection<WorkingHours>('workingHours').findOne({
    staffId,
    weekday: day.getDay(),
  })) as WorkingHours | null;
  if (!hours) return [];

  const [sh, sm] = hours.start.split(':').map(Number);
  const [eh, em] = hours.end.split(':').map(Number);
  const startMin = sh * 60 + sm;
  const endMin = eh * 60 + em;

  const dayStart = atLocal(dateStr, '00:00');
  const dayEnd = new Date(dayStart.getTime() + 24 * 3600 * 1000);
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
