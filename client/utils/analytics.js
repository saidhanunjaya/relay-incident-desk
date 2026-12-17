// Calendar dates keep local midnight boundaries intact across daylight saving changes.
export function dailyActivity(incidents, now, days) {
  const buckets = new Map();
  for (let offset = days - 1; offset >= 0; offset--) {
    const date = new Date(now.getFullYear(), now.getMonth(), now.getDate() - offset);
    buckets.set(date.toDateString(), { date, opened: 0, updates: 0 });
  }
  for (const item of incidents) {
    const start = buckets.get(new Date(item.createdAt).toDateString());
    if (start) start.opened++;
    // The first history entry is created with the incident.
    for (const event of item.history.slice(1)) {
      const day = buckets.get(new Date(event.at).toDateString());
      if (day) day.updates++;
    }
  }
  return [...buckets.values()];
}

export function groupByField(items, field) {
  const groups = new Map();
  for (const item of items) {
    const name = item[field];
    if (!groups.has(name)) groups.set(name, []);
    groups.get(name).push(item);
  }
  return [...groups].sort((a, b) => b[1].length - a[1].length || a[0].localeCompare(b[0]));
}
