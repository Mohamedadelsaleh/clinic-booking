import { redirect } from 'next/navigation';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { getDb } from '@/lib/db';
import type { Booking, Service, Staff } from '@/lib/types';
import { atLocal, dayKey } from '@/lib/slots';
import { addClinicDays } from '@/lib/clinic-time';
import { formatClinicTime } from '@/lib/clinic-time';
import Board from './board';

export const dynamic = 'force-dynamic';

export default async function Admin({ searchParams }: { searchParams: { date?: string } }) {
  const session = await getServerSession(authOptions);
  if (!session) redirect('/signin?next=/admin');

  const date = searchParams.date ?? dayKey(new Date());
  // the day's window is the clinic's midnight to midnight, not the server's
  const start = atLocal(date, '00:00');
  const end = atLocal(addClinicDays(date, 1), '00:00');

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
    time: formatClinicTime(b.startsAt),
    service: serviceById.get(b.serviceId)?.name ?? b.serviceId,
    staff: staffById.get(b.staffId)?.name ?? b.staffId,
    name: b.name,
    email: b.email,
    phone: b.phone ?? '',
    status: b.status,
  }));

  const role = (session.user as { role?: string })?.role ?? 'staff';

  return (
    <div className="mx-auto w-full max-w-5xl">
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-border/70 pb-6">
        <div>
          <p className="text-[11px] uppercase tracking-[0.2em] text-primary/70">Reception</p>
          <h1 className="mt-2 font-display text-[2rem] leading-[1.1] tracking-tight text-foreground sm:text-[2.4rem]">
            The day at the desk
          </h1>
        </div>
        <div className="text-right">
          <p className="text-[11px] uppercase tracking-[0.14em] text-muted-foreground">Signed in</p>
          <p className="mt-1 text-sm text-foreground">
            {session.user?.email}
            <span className="ml-2 rounded-full bg-secondary px-2 py-0.5 text-[10px] font-medium uppercase tracking-[0.12em] text-secondary-foreground">
              {role}
            </span>
          </p>
        </div>
      </div>

      <div className="mt-8">
        <Board
          date={date}
          rows={rows}
          services={services.map((s) => ({ id: s._id, name: s.name, minutes: s.minutes }))}
          staff={staff.map((p) => ({ id: p._id, name: p.name }))}
        />
      </div>
    </div>
  );
}
