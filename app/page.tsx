import Link from "next/link";
import { getDb } from "@/lib/db";
import { dayKey, nextDays, slotsFor } from "@/lib/slots";
import type { Service, Staff } from "@/lib/types";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { buttonVariants } from "@/components/ui/button";

export const dynamic = "force-dynamic";

export default async function Home() {
  const db = await getDb();
  const [services, staff] = await Promise.all([
    db.collection<Service>("services").find({}).sort({ minutes: 1 }).toArray(),
    db.collection<Staff>("staff").find({}).toArray(),
  ]);

  const today = dayKey(new Date());
  const horizon = nextDays(14);
  const people = await Promise.all(
    staff.map(async (p) => {
      for (const d of horizon) {
        const free = (await slotsFor(p._id, d)).filter((s) => !s.taken);
        if (free.length > 0) {
          const [y, m, dd] = d.split('-').map(Number);
          const name =
            d === today
              ? 'Today'
              : new Date(y, m - 1, dd).toLocaleDateString('en-GB', { weekday: 'short' });
          return { ...p, next: `${name} ${free[0].time}` as string | null };
        }
      }
      return { ...p, next: null as string | null };
    })
  );
  const todayLabel = new Date().toLocaleDateString("en-GB", { weekday: "long", day: "numeric", month: "long" });

  return (
    <div className="space-y-10">
      <section className="grid items-stretch gap-6 lg:grid-cols-[1.1fr_0.9fr]">
        <div className="flex flex-col justify-center gap-6 rounded-3xl border bg-card p-8 shadow-[0_1px_2px_rgba(16,32,32,0.04),0_24px_60px_-40px_rgba(16,32,32,0.35)] sm:p-10">
          <span className="w-fit rounded-full border border-primary/20 bg-accent/50 px-3 py-1 text-xs font-medium uppercase tracking-[0.14em] text-accent-foreground">
            Northside Clinic · Cairo
          </span>
          <h1 className="max-w-xl text-4xl leading-[1.05] sm:text-5xl lg:text-6xl">
            Book a slot that is really free.
          </h1>
          <p className="max-w-lg text-base leading-relaxed text-muted-foreground">
            Pick a service, choose who you want to see, and take one of the open times. When you confirm, the slot is
            held in the database itself, so two people cannot end up with the same time.
          </p>
          <div className="flex flex-wrap items-center gap-3">
            <Link href={`/book/${services[0]?._id ?? ''}`} className={buttonVariants({ size: 'lg' })}>
              Book an appointment
            </Link>
            <Link href="/my-bookings" className={buttonVariants({ variant: 'outline', size: 'lg' })}>
              I already booked
            </Link>
          </div>
        </div>

        <div className="panel relative overflow-hidden rounded-3xl p-8 text-primary-foreground sm:p-10">
          <div className="grain absolute inset-0 opacity-25" aria-hidden="true" />
          <div className="relative flex h-full flex-col justify-between gap-10">
            <div className="space-y-1.5">
              <p className="text-xs uppercase tracking-[0.18em] text-primary-foreground/70">Open today</p>
              <p className="font-display text-3xl leading-tight sm:text-4xl">{todayLabel}</p>
              <p className="font-display text-5xl leading-none sm:text-6xl">09:00</p>
              <p className="text-sm text-primary-foreground/80">to 17:00 · Saturday to Thursday</p>
            </div>
            <ul className="space-y-3">
              {people.map((p) => (
                <li key={p._id} className="flex items-center justify-between gap-3 border-t border-primary-foreground/15 pt-3">
                  <span className="flex items-center gap-3">
                    <span className="grid h-9 w-9 place-items-center rounded-full bg-primary-foreground/15 text-xs font-medium">
                      {p.initials}
                    </span>
                    <span className="text-sm">
                      <span className="block font-medium">{p.name}</span>
                      <span className="text-primary-foreground/70">{p.role}</span>
                    </span>
                  </span>
                  <span className="text-right text-xs">
                    {p.next ? (
                      <>
                        <span className="block text-primary-foreground/60">next free</span>
                        <span className="font-medium text-primary-foreground">{p.next}</span>
                      </>
                    ) : (
                      <span className="text-primary-foreground/60">none left this week</span>
                    )}
                  </span>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </section>

      <section className="grid gap-5 sm:grid-cols-2">
        {services.map((s) => (
          <Card key={s._id} className="flex flex-col">
            <CardHeader>
              <div className="flex items-start justify-between gap-3">
                <CardTitle className="text-lg">{s.name}</CardTitle>
                <Badge variant="outline">{s.minutes} min</Badge>
              </div>
              <CardDescription>{s.blurb}</CardDescription>
            </CardHeader>
            <CardContent className="mt-auto flex items-center justify-between">
              <span className="text-sm text-muted-foreground">{s.price} EGP</span>
              <Link href={`/book/${s._id}`} className={buttonVariants()}>
                Choose a time
              </Link>
            </CardContent>
          </Card>
        ))}
      </section>

    </div>
  );
}
