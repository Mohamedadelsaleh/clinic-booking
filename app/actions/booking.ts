'use server';

import { revalidatePath } from 'next/cache';
import { ObjectId } from 'mongodb';
import { z } from 'zod';
import { getDb } from '@/lib/db';
import type { Service, Staff } from '@/lib/types';

export type BookingResult =
  | { ok: true; id: string }
  | { ok: false; error: string; code?: 'SLOT_TAKEN' | 'INVALID' | 'UNKNOWN' };

const details = z.object({
  staffId: z.string().min(1),
  serviceId: z.string().min(1),
  startsAt: z.string().datetime(),
  name: z.string().trim().min(2, 'Give me a name to put on the booking.').max(80),
  email: z.string().trim().email('That email does not look right.'),
  phone: z.string().trim().max(40).optional().or(z.literal('')),
  note: z.string().trim().max(400).optional().or(z.literal('')),
});

export async function createBooking(input: unknown): Promise<BookingResult> {
  const parsed = details.safeParse(input);
  if (!parsed.success) {
    return { ok: false, error: parsed.error.issues[0]?.message ?? 'Something in that form is not right.', code: 'INVALID' };
  }
  const data = parsed.data;
  const db = await getDb();

  const [service, staff] = await Promise.all([
    db.collection<Service>('services').findOne({ _id: data.serviceId as never }),
    db.collection<Staff>('staff').findOne({ _id: data.staffId as never }),
  ]);
  if (!service || !staff) return { ok: false, error: 'That service or staff member is gone.', code: 'INVALID' };

  const startsAt = new Date(data.startsAt);
  if (startsAt.getTime() < Date.now()) {
    return { ok: false, error: 'That slot is in the past.', code: 'INVALID' };
  }
  const endsAt = new Date(startsAt.getTime() + service.minutes * 60_000);

  try {
    const res = await db.collection('bookings').insertOne({
      staffId: data.staffId,
      serviceId: data.serviceId,
      startsAt,
      endsAt,
      name: data.name,
      email: data.email.toLowerCase(),
      phone: data.phone || undefined,
      note: data.note || undefined,
      status: 'confirmed',
      createdAt: new Date(),
    });
    revalidatePath('/admin');
    revalidatePath('/my-bookings');
    return { ok: true, id: res.insertedId.toString() };
  } catch (err) {
    /* the database is the referee: two requests for one slot, one wins */
    if (typeof err === 'object' && err && (err as { code?: number }).code === 11000) {
      return { ok: false, error: 'Someone took that slot a moment before you did. Pick another time.', code: 'SLOT_TAKEN' };
    }
    return { ok: false, error: 'The booking did not save. Try again.', code: 'UNKNOWN' };
  }
}

export async function cancelBooking(id: string): Promise<BookingResult> {
  if (!ObjectId.isValid(id)) return { ok: false, error: 'Unknown booking.', code: 'INVALID' };
  const db = await getDb();
  const res = await db.collection('bookings').updateOne(
    { _id: new ObjectId(id) },
    { $set: { status: 'cancelled', cancelledAt: new Date() } }
  );
  revalidatePath('/admin');
  if (!res.matchedCount) return { ok: false, error: 'That booking is not there any more.', code: 'INVALID' };
  return { ok: true, id };
}

export async function addBookingByAdmin(input: unknown): Promise<BookingResult> {
  return createBooking(input);
}
