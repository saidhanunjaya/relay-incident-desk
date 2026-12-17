import test from 'node:test';
import assert from 'node:assert/strict';
import { dailyActivity, groupByField } from '../client/utils/analytics.js';

test('count updates across local midnight without counting creation twice', () => {
  const start = new Date(2025, 11, 31, 23, 59);
  const now = new Date(2026, 0, 1, 10);
  const incident = {
    createdAt: start.toISOString(),
    history: [{ at: start.toISOString() }, { at: now.toISOString() }],
  };
  const days = dailyActivity([incident], now, 3);
  assert.deepEqual(
    days.map((d) => [d.opened, d.updates]),
    [
      [0, 0],
      [1, 0],
      [0, 1],
    ],
  );
  assert.equal(dailyActivity([incident], now, 1)[0].updates, 1);
});

test('empty activity still includes each date in the requested window', () => {
  for (const days of [7, 14, 30]) {
    const series = dailyActivity([], new Date(2026, 0, 1), days);
    assert.equal(series.length, days);
    assert.ok(series.every((d) => d.opened === 0 && d.updates === 0));
  }
});

test('workload ranks owners by count with alphabetical ties and preserves records', () => {
  const records = ['Sam', 'Ava', 'Kai', 'Sam'].map((owner) => ({ owner, service: 'api' }));
  const groups = groupByField(records, 'owner');
  assert.deepEqual(
    groups.map(([name]) => name),
    ['Sam', 'Ava', 'Kai'],
  );
  assert.deepEqual(groups[0][1], [records[0], records[3]]);
  assert.deepEqual(groupByField(records, 'service'), [['api', records]]);
});
