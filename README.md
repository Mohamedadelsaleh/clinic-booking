# Northside Clinic — appointment booking

A small clinic booking app: pick a service, choose the doctor or hygienist, take a free slot, and get a confirmation. Reception gets a day view where they can see the day, cancel a booking, or add one for someone who called.

**Stack:** Next.js 14 (App Router, TypeScript), MongoDB (driver, no ORM), NextAuth (credentials, for reception only), shadcn/ui, Tailwind CSS, Framer Motion.

## How it is put together

- **Server first.** Pages are React Server Components. They read from MongoDB directly on the server; nothing about the database ships to the browser. Forms that change data are server actions, so a booking is a POST to the server, validated with Zod, then written.
- **Data lives in five collections:** `services`, `staff`, `workingHours`, `bookings`, `users`. Working hours are per person per weekday, with a slot length; the slot list is generated from those hours, minus the times already booked, minus anything in the past.
- **Free slots are computed, not stored.** `lib/slots.ts` builds the day's grid from working hours and subtracts confirmed bookings. A slot only becomes real when a booking row exists.
- **Reception is behind NextAuth.** `/admin` reads the session on the server and redirects to `/signin` if there isn't one. Passwords are compared against a stored hash; the seed uses a plain marker so the demo login works without a setup step.

## Double booking: why the database decides

The rule is one live booking per person per start time. It would be easy to check that in code: read the day, see the slot is free, then write. That check is a race. Two people can both read "10:00 is free" in the same few milliseconds, and both writes then succeed. The window is small, but it is exactly the window that matters, and it grows under load.

So the check is not in the code. It is an index in MongoDB:

```js
db.collection('bookings').createIndex(
  { staffId: 1, startsAt: 1 },
  { unique: true, partialFilterExpression: { status: 'confirmed' }, name: 'one_live_booking_per_slot' }
)
```

Two consequences:

1. **The second write cannot land.** If two requests race for the same slot, MongoDB accepts one insert and rejects the other with a duplicate key error (code 11000). The loser gets a plain message: "Someone took that slot a moment before you did. Pick another time." The list refreshes with that slot gone.
2. **Cancelling frees the slot.** The index is partial: it only covers rows with `status: 'confirmed'`. A cancelled booking drops out of the index, so the slot can be booked again, and the history of the cancelled row is still there. A plain unique index would have blocked the slot forever after one cancellation.

This is why `createBooking` does not check availability before inserting. It inserts and handles the duplicate key. The database is the referee, and it is the only thing in the system that sees both writes at once.

The failure path is tested, not assumed: two concurrent bookings for one slot produce one success and one `SLOT_TAKEN`.

## Running it

```bash
npm install
# .env.local
# MONGODB_URI=mongodb+srv://...
# MONGODB_DB=booking
# NEXTAUTH_SECRET=...
# NEXTAUTH_URL=http://localhost:3000
node scripts/seed.mjs   # services, staff, working hours, admin user, indexes
npm run dev
```

Demo reception login: `admin@clinic.test` / `reception123`.

## Routes

| Route | What it does |
| --- | --- |
| `/` | Services, with a link into the booking flow |
| `/book/[serviceId]` | Who, day, slot, details, confirm |
| `/booking/[id]` | Confirmation for one booking |
| `/my-bookings` | Look up bookings by email |
| `/signin` | Reception sign in |
| `/admin` | The day: bookings, cancel, add |
