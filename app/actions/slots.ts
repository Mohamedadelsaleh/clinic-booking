'use server';

import { nextDays, slotsFor } from '@/lib/slots';

export async function loadSlots(staffId: string, date: string) {
  return slotsFor(staffId, date);
}

export async function loadDays(count = 10) {
  return nextDays(count);
}
