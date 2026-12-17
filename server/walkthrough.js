import { once } from 'node:events';
import { appFor } from './app.js';
import { makeStore } from './store.js';
const server = appFor(makeStore(true), true).listen(0, '127.0.0.1');
await once(server, 'listening');
async function request(method, path, body) {
  const response = await fetch('http://127.0.0.1:' + server.address().port + '/api/' + path, {
    method,
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(body),
  });
  const result = await response.json();
  const record = result.incidents?.[0] || result;
  const { name, title, status, service, owner, severity, revision, error } = record;
  console.log(
    method + ' /api/' + path,
    response.status,
    JSON.stringify(
      {
        name,
        title,
        service,
        status,
        owner,
        severity,
        revision,
        error,
      },
      null,
      2,
    ),
  );
  return result;
}
try {
  await request('POST', 'services', {
    name: 'payments',
  });
  const fields = {
    title: 'Checkout timeout',
    owner: 'On-call',
    severity: 'High',
    service: 'payments',
  };
  const ticket = await request('POST', 'incidents', fields);
  const path = 'incidents/' + ticket._id;
  const update = {
    ...fields,
    revision: 0,
    status: 'Resolved',
    note: 'Verified checkout recovery',
  };
  await request('PUT', path, update);
  await request('PUT', path, update);
  await request('GET', 'desk');
} finally {
  server.close();
}
