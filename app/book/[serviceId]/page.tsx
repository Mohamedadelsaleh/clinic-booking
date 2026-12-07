import { notFound } from 'next/navigation';
import Link from 'next/link';
import { getDb } from '@/lib/db';
import type { Service, Staff } from '@/lib/types';
import { nextDays } from '@/lib/slots';
import { Badge } from '@/components/ui/badge';
import BookingFlow from './flow';

export const dynamic = 'force-dynamic';

export default async function BookPage({ params }: { params: { serviceId: string } }) {
  const db = await getDb();
  const service = await db.collection<Service>('services').findOne({ _id: params.serviceId as never });
  if (!service) notFound();
  const staff = await db
    .collection<Staff>('staff')
    .find({ serviceIds: params.serviceId })
    .toArray();

  return (
    <div className="space-y-8">
      <div className="space-y-2">
        <Link href="/" className="text-sm text-muted-foreground hover:underline">
          ← All services
        </Link>
        <div className="flex flex-wrap items-center gap-3">
          <h1 className="text-2xl font-semibold tracking-tight sm:text-3xl">{service.name}</h1>
          <Badge variant="outline">{service.minutes} min</Badge>
          <Badge variant="secondary">{service.price} EGP</Badge>
        </div>
        <p className="max-w-2xl text-muted-foreground">{service.blurb}</p>
      </div>

      <BookingFlow
        service={{ id: service._id, name: service.name, minutes: service.minutes, price: service.price }}
        staff={staff.map((p) => ({ id: p._id, name: p.name, role: p.role, initials: p.initials }))}
        days={nextDays(10)}
      />
    </div>
  );
}
