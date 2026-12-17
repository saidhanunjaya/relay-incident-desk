import 'dotenv/config';
import mongoose from 'mongoose';
import { makeStore } from './store.js';
import { appFor } from './app.js';
const demo = process.argv.includes('--demo');
const store = makeStore(demo);
if (!demo) {
  try {
    await mongoose.connect(process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/relay', {
      writeConcern: { w: 1, j: true },
      serverSelectionTimeoutMS: 5000,
    });
  } catch {
    console.error(
      'Cannot reach MongoDB. Check MONGODB_URI and database access, or run npm run demo.',
    );
    process.exit(1);
  }
}
await store.init();
if (demo) {
  // Fictional event times in minutes before launch, only for the in-memory preview.
  const minutesAgo = (minutes) => new Date(Date.now() - minutes * 60000);
  const samples = [
    [
      'Search results delayed',
      'search-index',
      'Low',
      'Sara Roy',
      'Resolved',
      7200,
      7070,
      'Search index rebuilt',
    ],
    [
      'Login retries above baseline',
      'auth-service',
      'High',
      'Arun Rao',
      'Resolved',
      4200,
      3880,
      'Login retries back to baseline',
    ],
    ['Slow dashboard render', 'web-console', 'Medium', 'Ava Patel', 'Open', 135],
    [
      'Consumer lag on order events',
      'event-stream',
      'High',
      'Sara Roy',
      'Investigating',
      275,
      55,
      'Reviewing consumer throughput',
    ],
    ['Elevated latency in AP South', 'edge-gateway', 'High', 'Arun Rao', 'Open', 82],
    [
      'Checkout requests timing out',
      'payments-api',
      'Critical',
      'Ava Patel',
      'Investigating',
      42,
      6,
      'Checking payment processor latency',
    ],
  ];
  for (const [title, service, severity, owner, status, age, updateAge, note] of samples) {
    await store.register(service);
    const start = minutesAgo(age);
    const history = [{ message: 'Incident opened', at: start }];
    if (status !== 'Open')
      history.push({
        message: status + ' · ' + note,
        at: minutesAgo(updateAge),
      });
    await store.create(
      {
        title,
        service,
        severity,
        owner,
        status,
        history,
        revision: history.length - 1,
      },
      start,
    );
  }
}
const port = Number(process.env.PORT || 4000);
appFor(store, demo).listen(port, '127.0.0.1', () =>
  console.log('Relay · http://127.0.0.1:' + port),
);
