import { seedDemo } from './demo.js';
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
if (demo) await seedDemo(store);
const port = Number(process.env.PORT || 4000);
appFor(store, demo).listen(
  port,
  process.env.RELAY_CONTAINER === '1' ? '0.0.0.0' : '127.0.0.1',
  () => console.log('Relay · http://127.0.0.1:' + port),
);
