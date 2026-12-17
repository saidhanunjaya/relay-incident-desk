import test from 'node:test';
import assert from 'node:assert/strict';
import { resolution } from '../client/utils/operations.js';
test('structured status takes precedence over display text', () => {
  const history = [{ status: 'Resolved', message: 'Restored', at: '2026-01-02T00:00:00Z' }];
  assert.equal(resolution({ status: 'Resolved', history }), Date.parse(history[0].at));
});
import {
  timing,
  clock,
  health,
  performanceStats,
  matches,
  csv,
} from '../client/utils/operations.js';

const start = new Date(2026, 11, 17, 23, 59, 59, 999);
const hour = 3600000;
const item = {
  owner: 'Sam',
  service: 'api',
  title: 'Checkout delay',
  severity: 'Critical',
  status: 'Open',
  createdAt: start.toISOString(),
  updatedAt: start.toISOString(),
  revision: 0,
  history: [{ at: start.toISOString(), message: 'Incident opened' }],
};
function event(hours, status = 'Resolved') {
  return { at: new Date(+start + hours * hour).toISOString(), message: status + ' · note' };
}

test('deadline uses elapsed time and continues beyond 24 hours', () => {
  assert.equal(timing(item, +start + hour).remaining, 0);
  assert.equal(timing(item, +start + 2 * hour).remaining, -hour);
  assert.equal(clock(26 * hour + 62000), '26:01:02');
});
test('resolution notes preserve the first resolution time in the latest closed period', () => {
  const closed = { ...item, status: 'Resolved', history: [...item.history, event(1), event(2)] };
  assert.equal(timing(closed).elapsed, hour);
  const reopened = { ...closed, status: 'Open', history: [...closed.history, event(3, 'Open')] };
  assert.equal(timing(reopened, +start + 4 * hour).elapsed, 4 * hour);
  const again = { ...closed, history: [...reopened.history, event(5), event(6)] };
  const unknown = { ...item, status: 'Resolved' };
  assert.deepEqual(performanceStats([item, unknown, closed, again]), {
    count: 2,
    met: 1,
    mean: 3 * hour,
  });
  assert.equal(performanceStats([unknown]).mean, null);
});
test('incident-based service labels distinguish active critical incidents', () => {
  assert.equal(health([]), 'No active incidents');
  assert.equal(health([{ severity: 'Low' }]), 'Degraded');
  assert.equal(health([{ severity: 'High' }, item]), 'Critical');
});
test('combine owner, service and inclusive local creation dates', () => {
  assert.ok(matches(item, { owner: 'Sam', service: 'api', from: '2026-12-17', to: '2026-12-17' }));
  assert.ok(!matches(item, { from: '2026-12-18' }));
  assert.ok(!matches(item, { owner: 'Sam', service: 'api-v2' }));
});
test('CSV quotes delimiters and escapes formula-like user input', () => {
  const report = csv([{ ...item, title: 'Timeout, "retry"', owner: '=1+1' }]);
  assert.ok(report.includes('"Timeout, ""retry"""'));
  assert.ok(report.includes('"\'=1+1"'));
});
