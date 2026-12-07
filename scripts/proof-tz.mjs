import { MongoClient } from 'mongodb';
import { readFileSync } from 'node:fs';
const env = Object.fromEntries(readFileSync('/downloads/booking/.env.local','utf8').split('\n').filter(l=>l.includes('=')).map(l=>[l.slice(0,l.indexOf('=')).trim(), l.slice(l.indexOf('=')+1).trim()]));
const c = await MongoClient.connect(env.MONGODB_URI);
const db = c.db(env.MONGODB_DB||'booking');
const email = process.argv[2];
if (email === 'clean') {
  const r = await db.collection('bookings').deleteMany({ email: { $in: ['demo@clinic.test','karim@clinic.test','nour@clinic.test','hala@clinic.test','proof@clinic.test'] } });
  console.log('deleted', r.deletedCount);
} else {
  const b = await db.collection('bookings').findOne({ email }, { sort: { createdAt: -1 } });
  if (!b) { console.log('no booking'); } else {
    console.log(JSON.stringify({
      id: String(b._id),
      startsAt_utc: new Date(b.startsAt).toISOString(),
      stored_type: b.startsAt.constructor.name,
      staffId: b.staffId,
      status: b.status,
    }, null, 1));
  }
}
await c.close();
