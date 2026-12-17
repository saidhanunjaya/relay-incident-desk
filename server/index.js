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
      serverSelectionTimeoutMS: 5000
    });
  } catch {
    console.error('Cannot reach MongoDB. Check MONGODB_URI and database access, or run npm run demo.');
    process.exit(1);
  }
}
await store.init();
if (demo) {
  const services = ['payments-api', 'edge-gateway', 'auth-service', 'event-stream', 'web-console', 'search-index'];
  for (const name of services) await store.register(name);
  const samples = [['Search results delayed', 5, 'Low', 'Sara Roy', 'Resolved'], ['Login retries above baseline', 2, 'High', 'Arun Rao', 'Resolved'], ['Slow dashboard render', 4, 'Medium', 'Ava Patel', 'Open'], ['Consumer lag on order events', 3, 'High', 'Sara Roy', 'Investigating'], ['Elevated latency in AP South', 1, 'High', 'Arun Rao', 'Open'], ['Checkout requests timing out', 0, 'Critical', 'Ava Patel', 'Investigating']];
  for (const [title, i, severity, owner, status] of samples) {
    await store.create({
      title,
      service: services[i],
      severity,
      owner,
      status,
      history: [{
        message: 'Demo record · ' + status,
        at: new Date()
      }]
    });
  }
}
const port = Number(process.env.PORT || 4000);
appFor(store, demo).listen(port, '127.0.0.1', () => console.log('Relay · http://127.0.0.1:' + port));
