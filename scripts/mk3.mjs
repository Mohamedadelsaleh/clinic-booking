import { MongoClient } from 'mongodb';
import { readFileSync } from 'node:fs';
const env = Object.fromEntries(readFileSync('/downloads/booking/.env.local','utf8').split('\n').filter(l=>l.includes('=')).map(l=>[l.slice(0,l.indexOf('=')).trim(), l.slice(l.indexOf('=')+1).trim()]));
const c = await MongoClient.connect(env.MONGODB_URI);
const db = c.db(env.MONGODB_DB||'booking');
const day = new Date(); day.setDate(day.getDate()+1);
const mk = (h,m) => new Date(Date.UTC(day.getFullYear(), day.getMonth(), day.getDate(), h-2, m, 0, 0)); // clinic wall clock (EET, UTC+2) to UTC
const rows = [
  { staffId:'stf-hana', serviceId:'svc-consult', h:9, m:0,  name:'Yasmine Haddad', email:'demo@clinic.test', phone:'+20 100 000 0000', status:'confirmed' },
  { staffId:'stf-omar', serviceId:'svc-dental',  h:10, m:30, name:'Karim El-Sayed', email:'karim@clinic.test', phone:'+20 101 222 3344', status:'confirmed' },
  { staffId:'stf-hana', serviceId:'svc-followup',h:12, m:0,  name:'Nour Abdel-Rahman', email:'nour@clinic.test', phone:'', status:'cancelled' },
  { staffId:'stf-omar', serviceId:'svc-scan',    h:14, m:30, name:'Hala Mansour', email:'hala@clinic.test', phone:'+20 106 555 7788', status:'confirmed' },
];
await db.collection('bookings').deleteMany({ email: { $in: ['demo@clinic.test','karim@clinic.test','nour@clinic.test','hala@clinic.test'] } });
for (const r of rows) {
  const startsAt = mk(r.h, r.m);
  const mins = r.serviceId === 'svc-scan' ? 45 : 30;
  await db.collection('bookings').insertOne({ staffId:r.staffId, serviceId:r.serviceId, startsAt, endsAt:new Date(startsAt.getTime()+mins*60000), name:r.name, email:r.email, phone:r.phone, note:'', status:r.status, createdAt:new Date() });
}
const dk = `${day.getFullYear()}-${String(day.getMonth()+1).padStart(2,'0')}-${String(day.getDate()).padStart(2,'0')}`;
console.log('date', dk, 'rows', rows.length);
await c.close();
