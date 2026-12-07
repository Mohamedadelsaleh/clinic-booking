'use client';

import { clinicInstant, formatClinicDate } from '@/lib/clinic-time';


import { useEffect, useRef, useState, useTransition } from 'react';
import { useRouter } from 'next/navigation';
import { AnimatePresence, motion } from 'framer-motion';
import { toast } from 'sonner';
import { loadSlots } from '@/app/actions/slots';
import { createBooking } from '@/app/actions/booking';
import type { Slot } from '@/lib/slots';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Skeleton } from '@/components/ui/skeleton';
import { cn } from '@/lib/utils';

type StaffLite = { id: string; name: string; role: string; initials: string };

const dayLabel = (iso: string) => {
  const date = clinicInstant(iso);
  return {
    weekday: formatClinicDate(date, { weekday: 'short' }),
    day: iso.slice(8, 10).replace(/^0/, ''),
    month: formatClinicDate(date, { month: 'short' }),
    full: formatClinicDate(date, { weekday: 'long', day: 'numeric', month: 'long' }),
  };
};

function Step({ n, title, children }: { n: number; title: string; children: React.ReactNode }) {
  return (
    <section className="space-y-4">
      <div className="flex items-center gap-3">
        <span className="grid h-7 w-7 place-items-center rounded-full bg-primary/10 text-xs font-semibold text-primary">
          {n}
        </span>
        <h2 className="text-sm font-medium uppercase tracking-[0.12em] text-muted-foreground">{title}</h2>
      </div>
      {children}
    </section>
  );
}

export default function BookingFlow({
  service,
  staff,
  days,
}: {
  service: { id: string; name: string; minutes: number; price: number };
  staff: StaffLite[];
  days: string[];
}) {
  const router = useRouter();
  const [staffId, setStaffId] = useState(staff[0]?.id ?? '');
  const [date, setDate] = useState(days[0]);
  const [slots, setSlots] = useState<Slot[] | null>(null);
  const [slot, setSlot] = useState<Slot | null>(null);
  const [form, setForm] = useState({ name: '', email: '', phone: '', note: '' });
  const [pending, startTransition] = useTransition();
  const [saving, setSaving] = useState(false);
  const autoPicked = useRef(false);

  useEffect(() => {
    if (!staffId || !date) return;
    let live = true;
    setSlots(null);
    setSlot(null);
    startTransition(() => {
      loadSlots(staffId, date).then((rows) => {
        if (!live) return;
        if (rows.length === 0 && !autoPicked.current) {
          const i = days.indexOf(date);
          if (i > -1 && i < days.length - 1) {
            setDate(days[i + 1]);
            return;
          }
        }
        autoPicked.current = true;
        setSlots(rows);
      });
    });
    return () => {
      live = false;
    };
  }, [staffId, date]);

  function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!slot) {
      toast.error('Pick a time first.');
      return;
    }
    setSaving(true);
    createBooking({
      staffId,
      serviceId: service.id,
      startsAt: slot.startsAt,
      name: form.name,
      email: form.email,
      phone: form.phone,
      note: form.note,
    })
      .then((res) => {
        if (res.ok) {
          router.push(`/booking/${res.id}`);
          return;
        }
        setSaving(false);
        toast.error(res.error);
        if (res.code === 'SLOT_TAKEN') {
          setSlot(null);
          loadSlots(staffId, date).then(setSlots);
        }
      })
      .catch(() => {
        setSaving(false);
        toast.error('The booking did not save. Try again.');
      });
  }

  const chosenStaff = staff.find((p) => p.id === staffId);

  return (
    <div className="grid gap-8 lg:grid-cols-[1.15fr_1fr]">
      <div className="space-y-9">
        <Step n={1} title="Who you would like to see">
          <div className="grid gap-3 sm:grid-cols-2">
            {staff.map((p) => {
              const active = staffId === p.id;
              return (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => setStaffId(p.id)}
                  className={cn(
                    'relative flex items-center gap-3 rounded-2xl border bg-card p-4 text-left transition',
                    active
                      ? 'border-primary/40 ring-2 ring-primary/25'
                      : 'border-border/70 hover:-translate-y-0.5 hover:shadow-[0_18px_40px_-32px_rgba(16,32,32,0.4)]'
                  )}
                >
                  <span
                    className={cn(
                      'grid h-11 w-11 place-items-center rounded-full text-sm font-medium',
                      active ? 'bg-primary text-primary-foreground' : 'bg-accent/60 text-accent-foreground'
                    )}
                  >
                    {p.initials}
                  </span>
                  <span className="text-sm">
                    <span className="block font-medium">{p.name}</span>
                    <span className="text-muted-foreground">{p.role}</span>
                  </span>
                  {active ? (
                    <motion.span
                      layoutId="staff-check"
                      className="absolute right-3 top-3 h-2 w-2 rounded-full bg-primary"
                    />
                  ) : null}
                </button>
              );
            })}
          </div>
        </Step>

        <Step n={2} title="Pick a day">
          <div className="-mx-1 flex gap-2 overflow-x-auto px-1 pb-2">
            {days.map((d) => {
              const l = dayLabel(d);
              const active = d === date;
              return (
                <button
                  key={d}
                  type="button"
                  onClick={() => setDate(d)}
                  className={cn(
                    'relative flex min-w-[68px] flex-col items-center rounded-2xl border px-3 py-2.5 transition',
                    active
                      ? 'border-primary bg-primary text-primary-foreground shadow-[0_18px_36px_-28px_rgba(16,32,32,0.7)]'
                      : 'border-border/70 bg-card hover:-translate-y-0.5 hover:bg-muted'
                  )}
                >
                  <span className={cn('text-[11px] uppercase tracking-[0.1em]', active ? 'text-primary-foreground/75' : 'text-muted-foreground')}>
                    {l.weekday}
                  </span>
                  <span className="font-display text-xl leading-tight">{l.day}</span>
                  <span className={cn('text-[11px]', active ? 'text-primary-foreground/75' : 'text-muted-foreground')}>
                    {l.month}
                  </span>
                </button>
              );
            })}
          </div>
        </Step>

        <Step n={3} title="Take a time">
          <AnimatePresence mode="wait">
            {slots === null ? (
              <motion.div key="loading" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="grid grid-cols-3 gap-2 sm:grid-cols-4">
                {Array.from({ length: 8 }).map((_, i) => (
                  <Skeleton key={i} className="h-11 rounded-xl" />
                ))}
              </motion.div>
            ) : slots.length === 0 ? (
              <motion.p
                key="empty"
                initial={{ opacity: 0, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0 }}
                className="rounded-2xl border border-dashed p-5 text-sm text-muted-foreground"
              >
                Nothing free that day. Try another day.
              </motion.p>
            ) : (
              <motion.div
                key={date + staffId}
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -8 }}
                transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
                className="grid grid-cols-3 gap-2 sm:grid-cols-4"
              >
                {slots.map((s) => {
                  const active = slot?.time === s.time;
                  return (
                    <button
                      key={s.time}
                      type="button"
                      disabled={s.taken}
                      onClick={() => setSlot(s)}
                      className={cn(
                        'relative h-11 overflow-hidden rounded-xl border text-sm tabular-nums transition',
                        s.taken && 'cursor-not-allowed border-dashed text-muted-foreground/60 line-through',
                        !s.taken && !active && 'border-border/70 bg-card hover:-translate-y-0.5 hover:border-primary/40',
                        active && 'border-primary text-primary-foreground'
                      )}
                    >
                      {active ? (
                        <motion.span
                          layoutId="slot-fill"
                          className="absolute inset-0 bg-primary"
                          transition={{ type: 'spring', stiffness: 420, damping: 34 }}
                        />
                      ) : null}
                      <span className="relative">{s.time}</span>
                    </button>
                  );
                })}
              </motion.div>
            )}
          </AnimatePresence>
        </Step>
      </div>

      <Card className="h-fit rounded-3xl border-border/70 shadow-[0_1px_2px_rgba(16,32,32,0.04),0_24px_60px_-44px_rgba(16,32,32,0.45)] lg:sticky lg:top-24">
        <CardHeader className="space-y-1">
          <p className="text-xs uppercase tracking-[0.14em] text-muted-foreground">Your appointment</p>
          <CardTitle className="font-display text-2xl font-medium">
            {slot ? slot.time : 'Choose a time'}
          </CardTitle>
          <p className="text-sm text-muted-foreground">
            {slot ? dayLabel(date).full : dayLabel(date).full}
            {chosenStaff ? ` · ${chosenStaff.name}` : ''}
          </p>
        </CardHeader>
        <CardContent>
          <form className="space-y-4" onSubmit={submit}>
            <div className="rounded-2xl bg-muted/60 p-4 text-sm">
              <div className="flex items-baseline justify-between gap-3">
                <span className="font-medium">{service.name}</span>
                <span className="text-muted-foreground">{service.price} EGP</span>
              </div>
              <p className="mt-1 text-muted-foreground">
                {service.minutes} minutes{slot ? ` · starts ${slot.time}` : ''}
              </p>
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="name">Full name</Label>
              <Input
                id="name"
                required
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                placeholder="Your name"
                className="rounded-xl"
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="email">Email</Label>
              <Input
                id="email"
                type="email"
                required
                value={form.email}
                onChange={(e) => setForm({ ...form, email: e.target.value })}
                placeholder="you@example.com"
                className="rounded-xl"
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="phone">Phone (optional)</Label>
              <Input
                id="phone"
                value={form.phone}
                onChange={(e) => setForm({ ...form, phone: e.target.value })}
                placeholder="+20 …"
                className="rounded-xl"
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="note">Anything we should know? (optional)</Label>
              <Textarea
                id="note"
                rows={3}
                value={form.note}
                onChange={(e) => setForm({ ...form, note: e.target.value })}
                className="rounded-xl"
              />
            </div>
            <Button type="submit" size="lg" className="w-full rounded-xl" disabled={saving || pending}>
              {saving ? 'Holding your slot…' : 'Confirm booking'}
            </Button>
            <p className="text-xs leading-relaxed text-muted-foreground">
              Confirming holds this exact time. If someone else takes it first, the database refuses the second booking
              and you will be asked to pick again.
            </p>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}
