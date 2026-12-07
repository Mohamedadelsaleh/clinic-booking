import { formatClinicDate, formatClinicTime } from '@/lib/clinic-time';
import Link from 'next/link';
import { getDb } from '@/lib/db';
import type { Booking, Service, Staff } from '@/lib/types';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';

export const dynamic = 'force-dynamic';

export default async function MyBookings({ searchParams }: { searchParams: { email?: string } }) {
  const email = (searchParams.email ?? '').trim().toLowerCase();
  const db = await getDb();

  let rows: Array<{ booking: Booking; service?: Service | null; staff?: Staff | null }> = [];
  if (email) {
    const bookings = await db
      .collection<Booking>('bookings')
      .find({ email })
      .sort({ startsAt: -1 })
      .limit(50)
      .toArray();
    rows = await Promise.all(
      bookings.map(async (booking) => ({
        booking,
        service: await db.collection<Service>('services').findOne({ _id: booking.serviceId as never }),
        staff: await db.collection<Staff>('staff').findOne({ _id: booking.staffId as never }),
      }))
    );
  }

  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <div className="space-y-1">
        <h1 className="text-2xl font-semibold tracking-tight">My bookings</h1>
        <p className="text-sm text-muted-foreground">Use the email you booked with.</p>
      </div>

      <form className="flex flex-wrap items-end gap-3" action="/my-bookings">
        <div className="flex-1 space-y-1.5">
          <Label htmlFor="email">Email</Label>
          <Input id="email" name="email" type="email" defaultValue={email} placeholder="you@example.com" required />
        </div>
        <Button type="submit">Find</Button>
      </form>

      {email && rows.length === 0 ? (
        <p className="rounded-lg border border-dashed p-4 text-sm text-muted-foreground">
          Nothing booked under {email} yet.
        </p>
      ) : null}

      <div className="space-y-3">
        {rows.map(({ booking, service, staff }) => {
          const when = new Date(booking.startsAt);
          return (
            <Card key={String(booking._id)}>
              <CardHeader className="flex-row items-start justify-between gap-3 space-y-0">
                <div>
                  <CardTitle className="text-base">{service?.name ?? 'Appointment'}</CardTitle>
                  <p className="text-sm text-muted-foreground">
                    {formatClinicDate(when, { weekday: 'short', day: 'numeric', month: 'short' })} ·{' '}
                    {formatClinicTime(when)} · {staff?.name}
                  </p>
                </div>
                <Badge variant={booking.status === 'confirmed' ? 'default' : 'secondary'}>{booking.status}</Badge>
              </CardHeader>
              <CardContent className="pt-0 text-sm">
                <Link className="text-muted-foreground hover:underline" href={`/booking/${String(booking._id)}`}>
                  Open booking
                </Link>
              </CardContent>
            </Card>
          );
        })}
      </div>
    </div>
  );
}
