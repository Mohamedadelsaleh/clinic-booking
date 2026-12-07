import { formatClinicDate, formatClinicTime } from '@/lib/clinic-time';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { ObjectId } from 'mongodb';
import { getDb } from '@/lib/db';
import type { Booking, Service, Staff } from '@/lib/types';
import { buttonVariants } from '@/components/ui/button';

export const dynamic = 'force-dynamic';

export default async function Confirmation({ params }: { params: { id: string } }) {
  if (!ObjectId.isValid(params.id)) notFound();
  const db = await getDb();
  const booking = await db.collection<Booking>('bookings').findOne({ _id: new ObjectId(params.id) });
  if (!booking) notFound();
  const [service, staff] = await Promise.all([
    db.collection<Service>('services').findOne({ _id: booking.serviceId as never }),
    db.collection<Staff>('staff').findOne({ _id: booking.staffId as never }),
  ]);
  const when = new Date(booking.startsAt);
  const confirmed = booking.status === 'confirmed';

  return (
    <div className="mx-auto max-w-2xl">
      <div className="panel relative overflow-hidden rounded-3xl px-6 py-10 text-primary-foreground sm:px-10 sm:py-12">
        <div className="grain absolute inset-0 opacity-20" aria-hidden="true" />
        <div className="relative space-y-3">
          <p className="text-xs uppercase tracking-[0.18em] text-primary-foreground/70">
            {confirmed ? 'Confirmed' : 'Cancelled'}
          </p>
          <h1 className="max-w-md font-display text-4xl leading-tight sm:text-5xl">
            {confirmed ? 'You are booked.' : 'This booking was cancelled.'}
          </h1>
          <p className="text-sm text-primary-foreground/80">
            {confirmed
              ? 'Keep this card, or send it to your calendar.'
              : 'The slot is free again for someone else.'}
          </p>
        </div>
      </div>

      <div className="-mt-8 px-2 sm:px-6">
        <div className="overflow-hidden rounded-3xl border border-border/70 bg-card shadow-[0_1px_2px_rgba(16,32,32,0.04),0_30px_70px_-50px_rgba(16,32,32,0.55)]">
          <div className="grid gap-6 p-6 sm:grid-cols-[auto_1fr] sm:p-8">
            <div className="sm:border-r sm:border-dashed sm:border-border sm:pr-8">
              <p className="text-xs uppercase tracking-[0.14em] text-muted-foreground">
                {formatClinicDate(when, { weekday: 'long' })}
              </p>
              <p className="font-display text-6xl leading-none">{formatClinicDate(when, { day: 'numeric' })}</p>
              <p className="mt-1 text-sm text-muted-foreground">
                {formatClinicDate(when, { month: 'long', year: 'numeric' })}
              </p>
            </div>
            <div className="space-y-4">
              <div>
                <p className="font-display text-3xl leading-tight">
                  {formatClinicTime(when)}
                </p>
                <p className="text-sm text-muted-foreground">
                  {service?.name} · {service?.minutes} minutes
                </p>
              </div>
              <dl className="grid gap-2 text-sm">
                <div className="flex justify-between gap-4 border-t border-border/70 pt-2">
                  <dt className="text-muted-foreground">Who</dt>
                  <dd>{staff?.name}</dd>
                </div>
                <div className="flex justify-between gap-4">
                  <dt className="text-muted-foreground">Name</dt>
                  <dd>{booking.name}</dd>
                </div>
                <div className="flex justify-between gap-4">
                  <dt className="text-muted-foreground">Email</dt>
                  <dd className="truncate">{booking.email}</dd>
                </div>
                <div className="flex justify-between gap-4">
                  <dt className="text-muted-foreground">Reference</dt>
                  <dd className="font-mono text-xs">{params.id.slice(-8).toUpperCase()}</dd>
                </div>
              </dl>
            </div>
          </div>
          {booking.note ? (
            <p className="border-t border-border/70 bg-muted/40 px-6 py-4 text-sm sm:px-8">{booking.note}</p>
          ) : null}
        </div>
      </div>

      <div className="mt-6 flex flex-wrap gap-3 px-2 sm:px-6">
        <a
          href={`/booking/${params.id}/calendar`}
          className={buttonVariants({ size: 'lg' })}
          download
        >
          Add to calendar
        </a>
        <Link href={`/my-bookings?email=${encodeURIComponent(booking.email)}`} className={buttonVariants({ variant: 'outline', size: 'lg' })}>
          My bookings
        </Link>
        <Link href="/" className={buttonVariants({ variant: 'ghost', size: 'lg' })}>
          Book another
        </Link>
      </div>
    </div>
  );
}
