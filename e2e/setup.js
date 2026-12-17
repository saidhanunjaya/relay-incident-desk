import { once } from 'node:events';
import { appFor } from '../server/app.js';
import { makeStore } from '../server/store.js';
import { seedDemo } from '../server/demo.js';
export default async function setup() {
  const store = makeStore(true);
  await store.init();
  await seedDemo(store);
  const server = appFor(store, true).listen(4399, '127.0.0.1');
  await once(server, 'listening');
  return () => new Promise((resolve) => server.close(resolve));
}
