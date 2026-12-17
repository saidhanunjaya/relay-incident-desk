import express from 'express';
import { stages, levels } from './store.js';
function check(valid, message, status = 400) {
  if (!valid)
    throw Object.assign(new Error(message), {
      status,
    });
}
function field(raw, label, max, min = 1) {
  check(
    typeof raw === 'string' && raw.trim().length >= min && raw.trim().length <= max,
    `${label} must be ${min}–${max} characters.`,
  );
  return raw.trim();
}
export function appFor(store, demo = false) {
  const app = express();
  app.disable('x-powered-by');
  app.use('/api', (req, res, next) => {
    res.set('Cache-Control', 'no-store');
    next();
  });
  app.use(
    express.json({
      limit: '16kb',
    }),
  );
  app.use(express.static('client/dist'));
  const route = (handler) => (req, res, next) => handler(req, res).catch(next);
  app.get(
    '/api/health',
    route(async (req, res) => {
      try {
        await store.ping();
        res.json({ status: 'ok', demo });
      } catch {
        res.status(503).json({ error: 'Storage unavailable.' });
      }
    }),
  );
  app.get(
    '/api/desk',
    route(async (req, res) => {
      const services = await store.services();
      const incidents = await store.list();
      res.json({
        services: services.sort(),
        incidents: incidents.sort((a, b) => b.updatedAt - a.updatedAt),
        demo,
      });
    }),
  );
  app.post(
    '/api/services',
    route(async (req, res) => {
      const name = field(req.body?.name, 'Service', 40).toLowerCase();
      check(name.length <= 40, 'Lowercase service name exceeds 40 characters.');
      res.status(201).json(await store.register(name));
    }),
  );
  async function details(body) {
    const title = field(body?.title, 'Title', 100, 4);
    const owner = field(body.owner, 'Owner', 50);
    const service = field(body.service, 'Service', 40);
    check(levels.includes(body.severity), 'Unknown severity.');
    check(await store.hasService(service), 'Select a registered service.');
    return {
      title,
      owner,
      service,
      severity: body.severity,
    };
  }
  app.post(
    '/api/incidents',
    route(async (req, res) => {
      const data = await details(req.body);
      res.status(201).json(
        await store.create({
          ...data,
          status: 'Open',
          history: [
            {
              at: new Date(),
              message: 'Incident opened',
              status: 'Open',
            },
          ],
        }),
      );
    }),
  );
  app.use('/api/incidents/:id', (req, res, next) => {
    check(/^[a-f0-9]{24}$/.test(req.params.id), 'Invalid ID.');
    check(
      Number.isSafeInteger(req.body?.revision) && req.body.revision >= 0,
      'Missing or invalid revision.',
    );
    next();
  });
  const conflict = 'Incident changed or deleted. Refresh and try again.';
  app.put(
    '/api/incidents/:id',
    route(async (req, res) => {
      const fields = await details(req.body);
      const { status, revision, note } = req.body;
      check(stages.includes(status), 'Invalid status.');
      const message = field(note, 'Update note', 300);
      const result = await store.change(
        req.params.id,
        revision,
        {
          ...fields,
          status,
        },
        {
          at: new Date(),
          message: status + ' · ' + message,
          status,
        },
      );
      check(result, conflict, 409);
      res.json(result);
    }),
  );
  app.delete(
    '/api/incidents/:id',
    route(async (req, res) => {
      check(await store.remove(req.params.id, req.body.revision), conflict, 409);
      res.sendStatus(204);
    }),
  );
  app.use((req, res) =>
    res.status(404).json({
      error: 'Route not found.',
    }),
  );
  app.use((error, req, res, _next) => {
    if (error.name === 'ValidationError')
      return res.status(400).json({ error: 'Invalid record fields.' });
    if (error.code === 11000)
      return res.status(409).json({
        error: 'Service already exists.',
      });
    const status = error.status || 500;
    if (status >= 500) console.error(error.name);
    res.status(status).json({
      error:
        status >= 500
          ? 'Database unavailable. Try again.'
          : status === 413
            ? 'Request exceeds 16 KB.'
            : error.type
              ? 'Invalid request body.'
              : error.message,
    });
  });
  return app;
}
