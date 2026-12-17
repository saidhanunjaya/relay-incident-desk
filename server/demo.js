export async function seedDemo(store) {
  // Fictional event times in minutes before launch, only for the in-memory preview.
  const minutesAgo = (minutes) => new Date(Date.now() - minutes * 60000);
  const samples = [
    [
      'Search results delayed',
      'search-index',
      'Low',
      'Sara Roy',
      'Resolved',
      7200,
      7070,
      'Search index rebuilt',
    ],
    [
      'Login retries above baseline',
      'auth-service',
      'High',
      'Arun Rao',
      'Resolved',
      4200,
      3880,
      'Login retries back to baseline',
    ],
    ['Slow dashboard render', 'web-console', 'Medium', 'Ava Patel', 'Open', 135],
    [
      'Consumer lag on order events',
      'event-stream',
      'High',
      'Sara Roy',
      'Investigating',
      275,
      55,
      'Reviewing consumer throughput',
    ],
    ['Elevated latency in AP South', 'edge-gateway', 'High', 'Arun Rao', 'Open', 82],
    [
      'Checkout requests timing out',
      'payments-api',
      'Critical',
      'Ava Patel',
      'Investigating',
      42,
      6,
      'Checking payment processor latency',
    ],
  ];
  for (const [title, service, severity, owner, status, age, updateAge, note] of samples) {
    await store.register(service);
    const start = minutesAgo(age);
    const history = [{ message: 'Incident opened', at: start, status: 'Open' }];
    if (status !== 'Open')
      history.push({
        message: status + ' · ' + note,
        status,
        at: minutesAgo(updateAge),
      });
    await store.create(
      {
        title,
        service,
        severity,
        owner,
        status,
        history,
        revision: history.length - 1,
      },
      start,
    );
  }
}
