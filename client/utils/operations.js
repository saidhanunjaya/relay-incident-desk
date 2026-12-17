export const targets = { Critical: 1, High: 4, Medium: 12, Low: 24 };

// A note on an already resolved incident must not move the resolution timestamp.
export function resolution(item) {
  if (item.status !== 'Resolved') return null;
  let end = null;
  for (const event of item.history) {
    if (event.status ? event.status === 'Resolved' : event.message.startsWith('Resolved · '))
      end ??= Date.parse(event.at);
    else end = null;
  }
  return end;
}

export function timing(item, now = Date.now()) {
  const start = Date.parse(item.createdAt);
  const end = resolution(item);
  if (item.status === 'Resolved' && end === null) return null;
  const elapsed = Math.max(0, (end ?? now) - start);
  return { elapsed, remaining: targets[item.severity] * 3600000 - elapsed };
}

export function clock(ms) {
  const seconds = Math.floor(Math.abs(ms) / 1000);
  return [Math.floor(seconds / 3600), Math.floor(seconds / 60) % 60, seconds % 60]
    .map((n) => String(n).padStart(2, '0'))
    .join(':');
}

export function performanceStats(items) {
  const resolved = items
    .filter((i) => i.status === 'Resolved')
    .map((i) => timing(i))
    .filter(Boolean);
  return {
    count: resolved.length,
    mean: resolved.length
      ? resolved.reduce((sum, t) => sum + t.elapsed, 0) / resolved.length
      : null,
    met: resolved.filter((t) => t.remaining >= 0).length,
  };
}

export function health(active) {
  if (active.some((i) => i.severity === 'Critical')) return 'Critical';
  return active.length ? 'Degraded' : 'No active incidents';
}

export function matches(item, filters) {
  const created = new Date(item.createdAt);
  return (
    (!filters.service || item.service === filters.service) &&
    (!filters.owner || item.owner === filters.owner) &&
    (!filters.from || created >= new Date(filters.from + 'T00:00:00')) &&
    (!filters.to || created <= new Date(filters.to + 'T23:59:59.999'))
  );
}

function quote(value) {
  const text = String(value);
  // Prevent spreadsheet programs from treating operator input as a formula.
  // eslint-disable-next-line no-control-regex -- spreadsheet prefixes can include control bytes
  const safe = /^[\s\u0000-\u001f]*[=+@-]/.test(text) ? "'" + text : text;
  return '"' + safe.replaceAll('"', '""') + '"';
}

export function csv(items) {
  const fields = [
    'title',
    'service',
    'severity',
    'status',
    'owner',
    'createdAt',
    'updatedAt',
    'revision',
  ];
  return [fields, ...items.map((item) => fields.map((key) => item[key]))]
    .map((row) => row.map(quote).join(','))
    .join('\r\n');
}

export function exportRows(items) {
  const url = URL.createObjectURL(
    new Blob(['\uFEFF', csv(items)], { type: 'text/csv;charset=utf-8' }),
  );
  const link = document.createElement('a');
  link.href = url;
  link.download = 'relay-incidents.csv';
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
