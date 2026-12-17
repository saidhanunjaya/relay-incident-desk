// Download a real MongoDB binary on first use. Keep local data between runs.
import 'dotenv/config';
import { MongoMemoryServer } from 'mongodb-memory-server-core';
import { mkdir } from 'node:fs/promises';
import { spawnSync } from 'node:child_process';
import { resolve } from 'node:path';

const dbPath = resolve('.relay-data');
await mkdir(dbPath, { recursive: true });
const db = await MongoMemoryServer.create({
  binary: { version: '7.0.24' },
  instance: { dbPath, storageEngine: 'wiredTiger' },
});
const uri = db.getUri('relay');
const result = spawnSync(process.execPath, ['--test', 'server/api.test.js'], {
  env: { ...process.env, TEST_MONGODB_URI: uri },
  stdio: 'inherit',
});
if (result.status !== 0) {
  await db.stop({ doCleanup: false });
  process.exit(1);
}
process.env.MONGODB_URI = uri;
process.once('SIGINT', async () => {
  await db.stop({ doCleanup: false });
  process.exit(0);
});
await import('./index.js');
