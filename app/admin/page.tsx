import { redirect } from 'next/navigation';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { getDb } from '@/lib/db';
import type { Booking, Service, Staff } from '@/lib/types';
import { dayKey } from '@/lib/slots';
import { Badge } from '@/components/ui/badge';
import Board from './board';

export const dynamic = 'force-dynamic';

export default async function Admin({ searchParams }: { searchParams: { date?: string } }) {
  const session = await getServerSession(authOptions);
  if (!session) redirect('/signin?next=/admin');

  const date = searchParams.date ?? dayKey(new Date());
  const [y, m, d] = date.split('-').map(Number);
  const start = new Date(y, m - 1, d, 0, 0, 0, 0);
  const end = new Date(start.getTime() + 24 * 3600 * 1000);

  const db = await getDb();
  const [bookings, services, staff] = await Promise.all([
    db
      .collection<Booking>('bookings')
      .find({ startsAt: { $gte: start, $lt: end } })
      .sort({ startsAt: 1 })
      .toArray(),
    db.collection<Service>('services').find({}).toArray(),
    db.collection<Staff>('staff').find({}).toArray(),
  ]);

  const serviceById = new Map(services.map((s) => [s._id, s]));
  const staffById = new Map(staff.map((p) => [p._id, p]));

  const rows = bookings.map((b) => ({
    id: String(b._id),
    time: new Date(b.startsAt).toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' }),
    service: serviceById.get(b.serviceId)?.name ?? b.serviceId,
    staff: staffById.get(b.staffId)?.name ?? b.staffId,
    name: b.name,
    email: b.email,
    phone: b.phone ?? '',
    status: b.status,
  }));

  const confirmed = rows.filter((r) => r.status === 'confirmed').length;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div className="space-y-1">
          <div className="flex items-center gap-2">
            <h1 className="text-2xl font-semibold tracking-tight">Reception</h1>
            <Badge variant="secondary">{(session.user as { role?: string })?.role ?? 'staff'}</Badge>
          </div>
          <p className="text-sm text-muted-foreground">
            Signed in as {session.user?.email}. {confirmed} confirmed on this day.
          </p>
        </div>
      </div>

      <Board
        date={date}
        rows={rows}
        services={services.map((s) => ({ id: s._id, name: s.name, minutes: s.minutes }))}
        staff={staff.map((p) => ({ id: p._id, name: p.name }))}
      />
    </div>
  );
}
