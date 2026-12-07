import { MongoClient } from 'mongodb';
import { readFileSync } from 'node:fs';

const env = Object.fromEntries(
  readFileSync('.env.local', 'utf8')
    .split('\n')
    .filter((l) => l.includes('='))
    .map((l) => [l.slice(0, l.indexOf('=')), l.slice(l.indexOf('=') + 1)])
);

const client = new MongoClient(env.MONGODB_URI);
await client.connect();
const db = client.db(env.MONGODB_DB || 'booking');

await db.collection('services').deleteMany({});
await db.collection('staff').deleteMany({});
await db.collection('workingHours').deleteMany({});
await db.collection('bookings').deleteMany({});
await db.collection('users').deleteMany({});

const services = [
  { _id: 'svc-consult', name: 'Consultation', minutes: 30, price: 350, blurb: 'A first look at what is going on, with a plan you can act on.' },
  { _id: 'svc-followup', name: 'Follow-up', minutes: 20, price: 200, blurb: 'A short check on how the plan is going and what changes.' },
  { _id: 'svc-scan', name: 'Ultrasound scan', minutes: 45, price: 600, blurb: 'Imaging on site, results explained before you leave.' },
  { _id: 'svc-dental', name: 'Dental cleaning', minutes: 40, price: 450, blurb: 'Scale, polish and a look at anything that needs watching.' },
];
await db.collection('services').insertMany(services);

const staff = [
  { _id: 'stf-hana', name: 'Dr. Hana Fouad', role: 'Internal medicine', initials: 'HF', serviceIds: ['svc-consult', 'svc-followup'], accent: 'emerald' },
  { _id: 'stf-omar', name: 'Dr. Omar Selim', role: 'Radiology', initials: 'OS', serviceIds: ['svc-scan', 'svc-consult'], accent: 'sky' },
  { _id: 'stf-nour', name: 'Nour Adel', role: 'Dental hygienist', initials: 'NA', serviceIds: ['svc-dental'], accent: 'amber' },
];
await db.collection('staff').insertMany(staff);

const hours = [];
for (const s of staff) {
  for (let d = 1; d <= 6; d++) {
    hours.push({ staffId: s._id, weekday: d, start: '09:00', end: '17:00', slotMinutes: 30 });
  }
}
await db.collection('workingHours').insertMany(hours);

/* the booking rule lives in the database: one live booking per staff member
   per start time. Cancelled bookings drop out of the index. */
await db.collection('bookings').createIndex(
  { staffId: 1, startsAt: 1 },
  { unique: true, name: 'one_live_booking_per_slot', partialFilterExpression: { status: 'confirmed' } }
);
await db.collection('bookings').createIndex({ startsAt: 1 });

await db.collection('users').insertMany([
  { _id: 'usr-admin', email: 'admin@clinic.test', name: 'Reception', role: 'admin', passwordHash: 'plain:reception123' },
]);

console.log(JSON.stringify({
  db: db.databaseName,
  services: await db.collection('services').countDocuments(),
  staff: await db.collection('staff').countDocuments(),
  workingHours: await db.collection('workingHours').countDocuments(),
  indexes: (await db.collection('bookings').indexes()).map((i) => i.name),
}, null, 1));

await client.close();
