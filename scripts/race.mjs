import { MongoClient } from 'mongodb';
import { readFileSync } from 'node:fs';

const env = Object.fromEntries(
  readFileSync('.env.local', 'utf8')
    .split('\n')
    .filter((l) => l.includes('='))
    .map((l) => [l.slice(0, l.indexOf('=')).trim(), l.slice(l.indexOf('=') + 1).trim()])
);

const client = await MongoClient.connect(env.MONGODB_URI);
const db = client.db(env.MONGODB_DB || 'booking');
const bookings = db.collection('bookings');

const indexes = await bookings.indexes();
console.log('indexes:', JSON.stringify(indexes.map((i) => ({ name: i.name, key: i.key, unique: !!i.unique, partial: i.partialFilterExpression || null }))));

const tomorrow = new Date();
tomorrow.setDate(tomorrow.getDate() + 1);
tomorrow.setHours(10, 0, 0, 0);

await bookings.deleteMany({ email: { $in: ['race-a@clinic.test', 'race-b@clinic.test'] } });

const doc = (who) => ({
  staffId: 'stf-hana',
  serviceId: 'svc-consult',
  startsAt: tomorrow,
  endsAt: new Date(tomorrow.getTime() + 30 * 60000),
  name: who,
  email: who,
  status: 'confirmed',
  createdAt: new Date(),
});

const results = await Promise.allSettled([bookings.insertOne(doc('race-a@clinic.test')), bookings.insertOne(doc('race-b@clinic.test'))]);
const summary = results.map((r) =>
  r.status === 'fulfilled' ? { ok: true, id: String(r.value.insertedId) } : { ok: false, code: r.reason?.code, name: r.reason?.name }
);
console.log('slot:', tomorrow.toISOString(), 'staff: stf-hana');
console.log('results:', JSON.stringify(summary));

const count = await bookings.countDocuments({ staffId: 'stf-hana', startsAt: tomorrow, status: 'confirmed' });
console.log('confirmed rows for that slot:', count);

await bookings.deleteMany({ email: { $in: ['race-a@clinic.test', 'race-b@clinic.test'] } });
console.log('cleaned up:', await bookings.countDocuments({ email: { $in: ['race-a@clinic.test', 'race-b@clinic.test'] } }));
await client.close();
