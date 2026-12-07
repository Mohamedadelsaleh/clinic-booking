import { ObjectId } from 'mongodb';
import { getDb } from '@/lib/db';
import type { Booking, Service, Staff } from '@/lib/types';

const stamp = (d: Date) => d.toISOString().replace(/[-:]/g, '').replace(/\.\d{3}/, '');

export async function GET(_req: Request, { params }: { params: { id: string } }) {
  if (!ObjectId.isValid(params.id)) return new Response('Not found', { status: 404 });
  const db = await getDb();
  const booking = await db.collection<Booking>('bookings').findOne({ _id: new ObjectId(params.id) });
  if (!booking) return new Response('Not found', { status: 404 });
  const [service, staff] = await Promise.all([
    db.collection<Service>('services').findOne({ _id: booking.serviceId as never }),
    db.collection<Staff>('staff').findOne({ _id: booking.staffId as never }),
  ]);

  const lines = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//Northside Clinic//Booking//EN',
    'BEGIN:VEVENT',
    `UID:${params.id}@northside.clinic`,
    `DTSTAMP:${stamp(new Date())}`,
    `DTSTART:${stamp(new Date(booking.startsAt))}`,
    `DTEND:${stamp(new Date(booking.endsAt))}`,
    `SUMMARY:${service?.name ?? 'Appointment'} at Northside Clinic`,
    `DESCRIPTION:With ${staff?.name ?? 'the clinic'}. Reference ${params.id.slice(-8)}.`,
    'LOCATION:Northside Clinic, 14 El-Nasr Street, Cairo',
    'END:VEVENT',
    'END:VCALENDAR',
  ];

  return new Response(lines.join('\r\n'), {
    headers: {
      'Content-Type': 'text/calendar; charset=utf-8',
      'Content-Disposition': `attachment; filename="northside-${params.id.slice(-8)}.ics"`,
    },
  });
}
