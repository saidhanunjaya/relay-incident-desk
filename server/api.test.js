import test from 'node:test';
import assert from 'node:assert/strict';
import { once } from 'node:events';
import mongoose from 'mongoose';
import { appFor } from './app.js';
import { makeStore } from './store.js';
async function exercise(t, memory) {
  const store = makeStore(memory);
  await store.init();
  const server = appFor(store, memory).listen(0, '127.0.0.1');
  t.after(() => server.close());
  await once(server, 'listening');
  async function call(method, path, status, body) {
    const response = await fetch('http://127.0.0.1:' + server.address().port + '/api/' + path, {
      method,
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(body),
    });
    assert.equal(response.status, status);
    if (status === 204) return;
    const result = await response.json();
    if (status >= 400) assert.ok(result.error);
    return result;
  }
  const fields = {
    service: 'api',
    title: 'Traffic spike',
    owner: 'Tester',
    severity: 'Critical',
  };
  await t.test('register and reject case-insensitive duplicate', async () => {
    await call('POST', 'services', 201, {
      name: 'API',
    });
    await call('POST', 'services', 409, {
      name: 'api',
    });
  });
  await t.test('reject unknown service, blank owner and invalid severity', async () => {
    for (const bad of [
      {
        service: 'unknown',
      },
      {
        owner: '  ',
      },
      {
        severity: 'Urgent',
      },
    ])
      await call('POST', 'incidents', 400, {
        ...fields,
        ...bad,
      });
  });
  await t.test('reject oversized bodies and non-string service names', async () => {
    await call('POST', 'services', 413, { name: 'x'.repeat(17000) });
    await call('POST', 'services', 400, { name: {} });
    await call('POST', 'services', 400, { name: 'İ'.repeat(40) });
  });
  await t.test('health reports the active storage mode', async () => {
    assert.deepEqual(await call('GET', 'health', 200), { status: 'ok', demo: memory });
  });
  const item = await call('POST', 'incidents', 201, fields);
  assert.equal(item.status, 'Open');
  const path = 'incidents/' + item._id;
  const change = {
    ...fields,
    revision: 0,
    status: 'Resolved',
    note: 'Traffic normal',
  };
  async function expectRejected(method, target, body) {
    const before = (await call('GET', 'desk', 200)).incidents;
    await call(method, target, 400, body);
    const after = (await call('GET', 'desk', 200)).incidents;
    assert.deepEqual(after, before);
  }
  for (const method of ['PUT', 'DELETE']) {
    const body = method === 'PUT' ? change : { revision: 0 };
    await t.test(`${method} rejects malformed incident IDs`, async () => {
      for (const id of [item._id.slice(1), 'g'.repeat(24)]) {
        await expectRejected(method, 'incidents/' + id, body);
      }
    });
    await t.test(`${method} rejects a missing revision`, async () => {
      const withoutRevision = { ...body };
      delete withoutRevision.revision;
      await expectRejected(method, path, withoutRevision);
    });
    for (const revision of [-1, 0.5]) {
      await t.test(`${method} rejects revision ${revision}`, async () => {
        await expectRejected(method, path, { ...body, revision });
      });
    }
  }
  await t.test('validate update and record history', async () => {
    await call('PUT', path, 400, {
      ...change,
      note: ' ',
    });
    const saved = await call('PUT', path, 200, change);
    assert.equal(saved.history.length, 2);
    assert.deepEqual(
      saved.history.map((entry) => entry.status),
      ['Open', 'Resolved'],
    );
    assert.equal(saved.revision, 1);
    assert.equal((await call('GET', 'desk', 200)).incidents[0].status, 'Resolved');
  });
  await t.test('stale writes and stale deletes fail', async () => {
    await call('PUT', path, 409, change);
    await call('DELETE', path, 409, {
      revision: 0,
    });
  });
  await t.test('only one concurrent reopen can append history', async () => {
    const reopen = { ...change, revision: 1, status: 'Open', note: 'Spike returned' };
    const url = 'http://127.0.0.1:' + server.address().port + '/api/' + path;
    const send = () =>
      fetch(url, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(reopen),
      });
    const responses = await Promise.all([send(), send()]);
    assert.deepEqual(responses.map((r) => r.status).sort(), [200, 409]);
    const [saved] = (await call('GET', 'desk', 200)).incidents;
    assert.equal(saved.revision, 2);
    assert.equal(saved.status, 'Open');
    assert.equal(saved.history.length, 3);
    assert.match(saved.history[2].message, /Spike returned/);
  });
  await t.test('delete and verify empty collection', async () => {
    await call('DELETE', path, 204, {
      revision: 2,
    });
    assert.deepEqual((await call('GET', 'desk', 200)).incidents, []);
  });
}
test('Express with memory adapter', (t) => exercise(t, true));
const uri = process.env.TEST_MONGODB_URI;
test(
  'MongoDB integration',
  {
    skip: !uri,
  },
  async (t) => {
    const dbName = 'relay_test_' + new mongoose.Types.ObjectId().toString();
    await mongoose.connect(uri, {
      dbName,
    });
    try {
      await exercise(t, false);
    } finally {
      if (mongoose.connection.name === dbName) await mongoose.connection.dropDatabase();
      await mongoose.disconnect();
    }
  },
);
