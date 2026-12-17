import 'dotenv/config';
import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { spawnSync } from 'node:child_process';
import { once } from 'node:events';
import mongoose from 'mongoose';
import { MongoMemoryServer } from 'mongodb-memory-server-core';
import { appFor } from './app.js';
import { makeStore } from './store.js';

test('restart MongoDB and Express with the same WiredTiger directory', async (t) => {
  const dbPath = await mkdtemp(join(tmpdir(), 'relay-check-'));
  t.after(() => rm(dbPath, { recursive: true, force: true, maxRetries: 3 }));
  async function run(check) {
    const db = await MongoMemoryServer.create({
      binary: { version: '7.0.24' },
      instance: { dbPath, storageEngine: 'wiredTiger' },
    });
    let server;
    try {
      const uri = db.getUri('relay');
      await mongoose.connect(uri, { writeConcern: { w: 1, j: true } });
      const store = makeStore();
      await store.init();
      server = appFor(store).listen(0, '127.0.0.1');
      await once(server, 'listening');
      await check(async (path, body) => {
        const response = await fetch('http://127.0.0.1:' + server.address().port + '/api/' + path, {
          method: body ? 'POST' : 'GET',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(body),
        });
        assert.ok(response.ok);
        return response.json();
      }, uri);
    } finally {
      server?.close();
      await mongoose.disconnect();
      await db.stop({ doCleanup: false });
    }
  }
  let id;
  await run(async (request, uri) => {
    const env = { ...process.env, TEST_MONGODB_URI: uri };
    delete env.NODE_TEST_CONTEXT;
    const result = spawnSync(process.execPath, ['--test', 'server/api.test.js'], {
      env,
      stdio: 'inherit',
    });
    assert.equal(result.status, 0);
    await request('services', { name: 'edge' });
    const saved = await request('incidents', {
      service: 'edge',
      title: 'Slow gateway',
      severity: 'High',
      owner: 'Test',
    });
    id = saved._id;
  });
  await run(async (request) => {
    const desk = await request('desk');
    assert.deepEqual(desk.services, ['edge']);
    assert.equal(desk.incidents[0]._id, id);
    assert.equal(desk.incidents[0].history[0].message, 'Incident opened');
  });
});
