'use client';

import { useEffect, useState, useTransition } from 'react';
import { useRouter } from 'next/navigation';
import { motion } from 'framer-motion';
import { toast } from 'sonner';
import { addBookingByAdmin, cancelBooking } from '@/app/actions/booking';
import { loadSlots } from '@/app/actions/slots';
import type { Slot } from '@/lib/slots';
import { Badge } from '@/components/ui/badge';
import { Button, buttonVariants } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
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
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';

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
    router.push(`/admin?date=${day}`);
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

  const pretty = new Date(date + 'T00:00:00').toLocaleDateString('en-GB', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
  });

  return (
    <Card>
      <CardHeader className="flex flex-wrap items-center justify-between gap-3">
        <div className="space-y-1">
          <CardTitle className="text-lg">{pretty}</CardTitle>
          <p className="text-sm text-muted-foreground">The day at a glance.</p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Button variant="outline" size="sm" onClick={() => shift(-1)}>
            ← Previous
          </Button>
          <Button variant="outline" size="sm" onClick={() => shift(1)}>
            Next →
          </Button>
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
      </CardHeader>
      <CardContent>
        {rows.length === 0 ? (
          <p className="rounded-lg border border-dashed p-6 text-center text-sm text-muted-foreground">
            Nothing booked on this day.
          </p>
        ) : (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 0.2 }}>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Time</TableHead>
                  <TableHead>Service</TableHead>
                  <TableHead>Who</TableHead>
                  <TableHead>Patient</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead />
                </TableRow>
              </TableHeader>
              <TableBody>
                {rows.map((r) => (
                  <TableRow key={r.id} className={r.status === 'cancelled' ? 'opacity-55' : ''}>
                    <TableCell className="font-medium">{r.time}</TableCell>
                    <TableCell>{r.service}</TableCell>
                    <TableCell>{r.staff}</TableCell>
                    <TableCell>
                      <span className="block">{r.name}</span>
                      <span className="text-xs text-muted-foreground">{r.email}</span>
                    </TableCell>
                    <TableCell>
                      <Badge variant={r.status === 'confirmed' ? 'default' : 'secondary'}>{r.status}</Badge>
                    </TableCell>
                    <TableCell className="text-right">
                      {r.status === 'confirmed' ? (
                        <Button
                          size="sm"
                          variant="ghost"
                          disabled={pending}
                          onClick={() => cancel(r.id)}
                          className="text-destructive"
                        >
                          Cancel
                        </Button>
                      ) : null}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </motion.div>
        )}
      </CardContent>
    </Card>
  );
}
