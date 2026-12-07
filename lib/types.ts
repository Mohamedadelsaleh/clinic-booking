import type { ObjectId } from 'mongodb';

export type Service = { _id: string; name: string; minutes: number; price: number; blurb: string };
export type Staff = { _id: string; name: string; role: string; initials: string; serviceIds: string[] };
export type WorkingHours = { staffId: string; weekday: number; start: string; end: string; slotMinutes: number };
export type Booking = {
  _id?: ObjectId | string;
  staffId: string;
  serviceId: string;
  startsAt: Date;
  endsAt: Date;
  name: string;
  email: string;
  phone?: string;
  note?: string;
  status: 'confirmed' | 'cancelled';
  createdAt: Date;
};
