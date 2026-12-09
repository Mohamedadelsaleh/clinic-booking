'use client';

import { useEffect, useState, useTransition } from 'react';
import { useRouter } from 'next/navigation';
import { AnimatePresence, motion } from 'framer-motion';
import { toast } from 'sonner';
import { addBookingByAdmin, cancelBooking } from '@/app/actions/booking';
import { clinicDayKey, clinicInstant, formatClinicDate } from '@/lib/clinic-time';
import { loadSlots } from '@/app/actions/slots';
import type { Slot } from '@/lib/slots';
import { Button, buttonVariants } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog';

type Row = {
  id: string;
  time: string;
  service: string;
  staff: string;
  name: string;
  email: string;
  phone: string;
  status: string;
};

const dayLabel = (date: string) =>
  formatClinicDate(clinicInstant(date), { weekday: 'long', day: 'numeric', month: 'long' });

const shortLabel = (date: string) =>
  formatClinicDate(clinicInstant(date), { weekday: 'short', day: 'numeric', month: 'short' });

export default function Board({
  date,
  rows,
  services,
  staff,
}: {
  date: string;
  rows: Row[];
  services: { id: string; name: string; minutes: number }[];
  staff: { id: string; name: string }[];
}) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [open, setOpen] = useState(false);

  const [form, setForm] = useState({
    serviceId: services[0]?.id ?? '',
    staffId: staff[0]?.id ?? '',
    time: '',
    name: '',
    email: '',
    phone: '',
  });
  const [slots, setSlots] = useState<Slot[] | null>(null);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!open) return;
    setSlots(null);
    setForm((f) => ({ ...f, time: '' }));
    loadSlots(form.staffId, date).then(setSlots);
  }, [open, form.staffId, date]);

  function move(day: string) {
    // keep the transition open until the new day has rendered, so the rail can
    // show that the click landed instead of sitting still
    startTransition(() => {
      router.push(`/admin?date=${day}`);
    });
  }

  function cancel(id: string) {
    startTransition(() => {
      cancelBooking(id).then((res) => {
        if (res.ok) {
          toast.success('Booking cancelled.');
          router.refresh();
        } else {
          toast.error(res.error);
        }
      });
    });
  }

  function add(e: React.FormEvent) {
    e.preventDefault();
    const slot = slots?.find((s) => s.time === form.time);
    if (!slot) {
      toast.error('Pick a free time.');
      return;
    }
    setSaving(true);
    addBookingByAdmin({
      staffId: form.staffId,
      serviceId: form.serviceId,
      startsAt: slot.startsAt,
      name: form.name,
      email: form.email,
      phone: form.phone,
    }).then((res) => {
      setSaving(false);
      if (res.ok) {
        toast.success('Booking added.');
        setOpen(false);
        setForm({ ...form, name: '', email: '', phone: '', time: '' });
        router.refresh();
      } else {
        toast.error(res.error);
      }
    });
  }

  const shift = (n: number) => {
    const [y, m, d] = date.split('-').map(Number);
    const next = new Date(y, m - 1, d + n);
    const pad = (v: number) => String(v).padStart(2, '0');
    move(`${next.getFullYear()}-${pad(next.getMonth() + 1)}-${pad(next.getDate())}`);
  };

  const todayKey = clinicDayKey(new Date());
  const isToday = date === todayKey;

  return (
    <section className="grid gap-8 lg:grid-cols-[minmax(0,15rem)_minmax(0,1fr)] lg:gap-12">
      {/* day rail */}
      <div className="lg:sticky lg:top-8 lg:self-start">
        <p className="text-[11px] uppercase tracking-[0.18em] text-muted-foreground">
          {isToday ? 'Today' : 'Viewing'}
        </p>
        <h2 className="mt-1 flex items-center gap-2 font-display text-[1.75rem] leading-[1.15] tracking-tight text-foreground">
          {dayLabel(date)}
          {pending ? (
            <span
              aria-hidden="true"
              className="inline-block h-4 w-4 animate-spin rounded-full border-2 border-primary/30 border-t-primary"
            />
          ) : null}
        </h2>
        <div className="mt-4 flex items-center gap-1" aria-busy={pending}>
          <button
            type="button"
            onClick={() => shift(-1)}
            aria-label="Previous day"
            className="grid h-9 w-9 place-items-center rounded-full border border-border/70 text-muted-foreground transition-colors hover:border-primary/40 hover:text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/60"
          >
            ←
          </button>
          <button
            type="button"
            onClick={() => shift(1)}
            aria-label="Next day"
            className="grid h-9 w-9 place-items-center rounded-full border border-border/70 text-muted-foreground transition-colors hover:border-primary/40 hover:text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/60"
          >
            →
          </button>
          <button
            type="button"
            onClick={() => move(todayKey)}
            className="ml-1 rounded-full px-3 py-1.5 text-[12px] font-medium text-primary/80 transition-colors hover:bg-secondary hover:text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/60"
          >
            Jump to today
          </button>
        </div>

        <div className="mt-5 rounded-2xl border border-border/60 bg-card/70 p-4 lg:mt-6">
          <div className="flex items-baseline gap-2 lg:block">
            <p className="font-display text-3xl leading-none text-primary tabular-nums">
              {rows.filter((r) => r.status === 'confirmed').length}
            </p>
            <p className="text-[11px] uppercase tracking-[0.14em] text-muted-foreground lg:mt-1">
              on the books
            </p>
          </div>
          <p className="mt-3 border-t border-border/60 pt-3 text-[12px] leading-relaxed text-muted-foreground">
            {rows.length === 0
              ? 'The desk is clear.'
              : `${rows.length} total, ${rows.filter((r) => r.status === 'cancelled').length} cancelled.`}
          </p>
        </div>
      </div>

      {/* the day */}
      <div className="min-w-0" data-pending={pending ? 'true' : 'false'}>
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border/70 pb-3">
          <p className="text-[11px] uppercase tracking-[0.18em] text-muted-foreground">
            Schedule · {shortLabel(date)}
          </p>
          <Dialog open={open} onOpenChange={setOpen}>
            <DialogTrigger className={buttonVariants({ size: 'sm' })}>Add booking</DialogTrigger>
            <DialogContent>
              <DialogHeader>
                <DialogTitle>Add a booking</DialogTitle>
                <DialogDescription>For someone who called or walked in.</DialogDescription>
              </DialogHeader>
              <form className="space-y-3" onSubmit={add}>
                <div className="grid gap-3 sm:grid-cols-2">
                  <div className="space-y-1.5">
                    <Label>Service</Label>
                    <select
                      className="h-9 w-full rounded-md border bg-background px-2 text-sm"
                      value={form.serviceId}
                      onChange={(e) => setForm({ ...form, serviceId: e.target.value })}
                    >
                      {services.map((s) => (
                        <option key={s.id} value={s.id}>
                          {s.name}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div className="space-y-1.5">
                    <Label>Who</Label>
                    <select
                      className="h-9 w-full rounded-md border bg-background px-2 text-sm"
                      value={form.staffId}
                      onChange={(e) => setForm({ ...form, staffId: e.target.value })}
                    >
                      {staff.map((p) => (
                        <option key={p.id} value={p.id}>
                          {p.name}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>
                <div className="space-y-1.5">
                  <Label>Time</Label>
                  {slots === null ? (
                    <p className="text-sm text-muted-foreground">Loading…</p>
                  ) : slots.length === 0 ? (
                    <p className="text-sm text-muted-foreground">No free times that day.</p>
                  ) : (
                    <div className="grid grid-cols-4 gap-2">
                      {slots.map((s) => (
                        <Button
                          key={s.time}
                          type="button"
                          size="sm"
                          variant={form.time === s.time ? 'default' : 'outline'}
                          disabled={s.taken}
                          onClick={() => setForm({ ...form, time: s.time })}
                        >
                          {s.time}
                        </Button>
                      ))}
                    </div>
                  )}
                </div>
                <div className="grid gap-3 sm:grid-cols-2">
                  <div className="space-y-1.5">
                    <Label>Name</Label>
                    <Input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} required />
                  </div>
                  <div className="space-y-1.5">
                    <Label>Email</Label>
                    <Input
                      type="email"
                      value={form.email}
                      onChange={(e) => setForm({ ...form, email: e.target.value })}
                      required
                    />
                  </div>
                </div>
                <div className="space-y-1.5">
                  <Label>Phone (optional)</Label>
                  <Input value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} />
                </div>
                <Button type="submit" className="w-full" disabled={saving}>
                  {saving ? 'Adding…' : 'Add booking'}
                </Button>
              </form>
            </DialogContent>
          </Dialog>
        </div>

        {rows.length === 0 ? (
          <div className="mt-8 rounded-2xl border border-dashed border-border/80 px-6 py-12 text-center">
            <p className="font-display text-xl text-foreground">Nothing booked.</p>
            <p className="mx-auto mt-1 max-w-xs text-sm leading-relaxed text-muted-foreground">
              This day is open. Walk-ins can be added from here and they hold the slot like any other booking.
            </p>
          </div>
        ) : (
          <ul className="mt-2 divide-y divide-border/60">
            <AnimatePresence initial={false}>
              {rows.map((r, i) => (
                <motion.li
                  key={r.id}
                  layout
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, height: 0 }}
                  transition={{ duration: 0.28, delay: Math.min(i * 0.03, 0.24), ease: [0.22, 1, 0.36, 1] }}
                  className={`group grid grid-cols-[3.25rem_minmax(0,1fr)] items-start gap-3 py-4 sm:grid-cols-[4.5rem_minmax(0,1fr)_auto] sm:gap-5 ${
                    r.status === 'cancelled' ? 'opacity-45' : ''
                  }`}
                >
                  <span className="pt-0.5 font-display text-[17px] tabular-nums leading-6 text-primary">
                    {r.time}
                  </span>
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
                      <p
                        className={`truncate text-[15px] font-medium leading-6 text-foreground ${
                          r.status === 'cancelled' ? 'line-through decoration-1' : ''
                        }`}
                      >
                        {r.name}
                      </p>
                      {r.status === 'confirmed' ? (
                        <span className="rounded-full bg-secondary px-2 py-0.5 text-[10px] font-medium uppercase tracking-[0.12em] text-secondary-foreground">
                          confirmed
                        </span>
                      ) : (
                        <span className="rounded-full border border-border px-2 py-0.5 text-[10px] font-medium uppercase tracking-[0.12em] text-muted-foreground">
                          cancelled
                        </span>
                      )}
                    </div>
                    <p className="truncate text-[13px] leading-5 text-muted-foreground">
                      {r.service} · {r.staff}
                    </p>
                    <p className="truncate text-[11px] leading-4 text-muted-foreground/80">
                      {r.email}
                      {r.phone ? ` · ${r.phone}` : ''}
                    </p>
                    {r.status === 'confirmed' ? (
                      <button
                        type="button"
                        disabled={pending}
                        onClick={() => cancel(r.id)}
                        className="mt-1.5 rounded-full border border-border/70 px-2.5 py-1 text-[12px] font-medium text-muted-foreground transition-colors hover:border-destructive/40 hover:bg-destructive/10 hover:text-destructive focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/60 disabled:opacity-50 sm:hidden"
                      >
                        Cancel
                      </button>
                    ) : null}
                  </div>
                  <div className="hidden items-center justify-end gap-2 pt-0.5 sm:flex">
                    {r.status === 'confirmed' ? (
                      <button
                        type="button"
                        disabled={pending}
                        onClick={() => cancel(r.id)}
                        className="rounded-full px-2.5 py-1 text-[12px] font-medium text-muted-foreground transition-colors hover:bg-destructive/10 hover:text-destructive focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/60 disabled:opacity-50"
                      >
                        Cancel
                      </button>
                    ) : null}
                  </div>
                </motion.li>
              ))}
            </AnimatePresence>
          </ul>
        )}
      </div>
    </section>
  );
}
