import React, { useState, useEffect, useRef } from 'react';
import { createRoot } from 'react-dom/client';
import {
  Activity,
  Plus,
  RefreshCw,
  Search,
  X,
  ChevronRight,
  Server,
  CheckCircle2,
  TriangleAlert,
  RadioTower,
  Trash2,
} from 'lucide-react';
import './style.css';
const stages = ['Open', 'Investigating', 'Resolved'];
const levels = ['Critical', 'High', 'Medium', 'Low'];
async function api(path, method = 'GET', body) {
  const response = await fetch('/api/' + path, {
    method,
    signal: AbortSignal.timeout(15000),
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(body),
  });
  if (response.status === 204) return;
  const data = await response.json();
  if (!response.ok) throw new Error(data.error);
  return data;
}
function Select({ items, ...props }) {
  return (
    <select {...props}>
      {items.map((item) => (
        <option key={item}>{item}</option>
      ))}
    </select>
  );
}
function Editor({ item, services, close, refresh }) {
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const service = item === 'service';
  const existing = !!item._id;
  async function save(event, remove = false) {
    event.preventDefault();
    if (busy) return;
    setError('');
    if (remove && !confirm('Delete this incident and its history?')) return;
    setBusy(true);
    try {
      const fields = Object.fromEntries(
        new FormData(event.currentTarget.form || event.currentTarget),
      );
      const path = service ? 'services' : existing ? 'incidents/' + item._id : 'incidents';
      await api(
        path,
        remove ? 'DELETE' : existing ? 'PUT' : 'POST',
        existing
          ? {
              ...fields,
              revision: item.revision,
            }
          : fields,
      );
      close();
      await refresh();
    } catch (e) {
      setError(
        e.name === 'TimeoutError' || e instanceof TypeError
          ? 'Save could not be confirmed. Refresh before retrying.'
          : e.message,
      );
      setBusy(false);
    }
  }
  return (
    <dialog
      aria-labelledby="editor-title"
      ref={(node) => {
        if (node && !node.open) node.showModal();
      }}
      onCancel={(e) => (busy ? e.preventDefault() : close())}
    >
      <form onSubmit={save}>
        <header>
          <h2 id="editor-title">
            {service ? 'Add service' : existing ? 'Update incident' : 'New incident'}
          </h2>
          <button type="button" disabled={busy} aria-label="Close" onClick={close}>
            <X />
          </button>
        </header>
        {service ? (
          <label>
            Service name
            <input name="name" required maxLength={40} placeholder="payments-api" />
          </label>
        ) : (
          <>
            <label>
              Title
              <input
                name="title"
                required
                minLength={4}
                maxLength={100}
                defaultValue={item.title}
              />
            </label>
            <label>
              Service
              <Select name="service" items={services} defaultValue={item.service} />
            </label>
            <label>
              Severity
              <Select name="severity" items={levels} defaultValue={item.severity || 'Medium'} />
            </label>
            <label>
              Owner
              <input name="owner" required maxLength={50} defaultValue={item.owner} />
            </label>
            {existing && (
              <>
                <label>
                  Status
                  <Select name="status" items={stages} defaultValue={item.status} />
                </label>
                <label>
                  Update note
                  <input name="note" required maxLength={300} placeholder="What changed?" />
                </label>
                <details>
                  <summary>Activity history ({item.history.length})</summary>
                  {[...item.history].reverse().map((event, index) => (
                    <p key={index}>
                      {event.message}
                      <small>{new Date(event.at).toLocaleString()}</small>
                    </p>
                  ))}
                </details>
              </>
            )}
          </>
        )}
        {error && <p role="alert">{error}</p>}
        <footer>
          {existing && (
            <button type="button" disabled={busy} onClick={(e) => save(e, true)}>
              <Trash2 />
              Delete
            </button>
          )}
          <button disabled={busy} className="primary">
            {busy
              ? 'Saving…'
              : service
                ? 'Add service'
                : existing
                  ? 'Save changes'
                  : 'Create incident'}
          </button>
        </footer>
      </form>
    </dialog>
  );
}
function Desk() {
  const [data, setData] = useState({
    services: [],
    incidents: [],
  });
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);
  const [item, edit] = useState(null);
  const [query, search] = useState('');
  const searchInput = useRef(null);
  const [status, filter] = useState('All statuses');
  const [severity, rank] = useState('All severities');
  const [updated, setUpdated] = useState(null);
  const [catalog, toggle] = useState(false);
  async function refresh() {
    setLoading(true);
    try {
      setData(await api('desk'));
      setUpdated(new Date());
      setError('');
    } catch (e) {
      setError(
        'Refresh failed. Check the server and try again. Any displayed data may be out of date.',
      );
    } finally {
      setLoading(false);
    }
  }
  useEffect(() => {
    refresh();
  }, []);
  const { services, incidents, demo } = data;
  const active = incidents.filter((i) => i.status !== 'Resolved');
  const affected = new Set(active.map((i) => i.service));
  const hasFilters = query.trim() !== '' || status !== 'All statuses' || severity !== 'All severities';
  function clearFilters() {
    search('');
    filter('All statuses');
    rank('All severities');
    searchInput.current?.focus();
  }

  const visible = incidents.filter(
    (i) =>
      (status === 'All statuses' || i.status === status) &&
      (severity === 'All severities' || i.severity === severity) &&
      [i.title, i.owner, i.service].join(' ').toLowerCase().includes(query.trim().toLowerCase()),
  );
  const stats = [
    ['Active incidents', active.length, RadioTower, 'blue'],
    [
      'Critical active',
      active.filter((i) => i.severity === 'Critical').length,
      TriangleAlert,
      'red',
    ],
    ['Affected services', affected.size, Server, 'purple'],
    ['Resolved', incidents.length - active.length, CheckCircle2, 'green'],
  ];
  return (
    <>
      <nav>
        <header>
          <b>
            <Activity /> Relay
          </b>
          <span>Cloud operations</span>
          <aside>{demo ? 'Demo · temporary data' : 'Incident desk'}</aside>
        </header>
      </nav>
      <main>
        <header className="heading">
          <div className="title">
            <h1>{catalog ? 'Services' : 'Incident overview'}</h1>
            <small role="status">
              {loading
                ? 'Loading dashboard…'
                : updated
                  ? 'Last synced at ' + updated.toLocaleTimeString()
                  : 'Waiting for server'}
            </small>
          </div>
          <button
            aria-label="Refresh"
            title="Refresh dashboard"
            disabled={loading}
            onClick={refresh}
          >
            <RefreshCw />
          </button>
          <button
            className="primary"
            disabled={loading || !updated}
            onClick={() => edit(catalog || !services.length ? 'service' : {})}
          >
            <Plus />
            {catalog || !services.length ? 'Add service' : 'New incident'}
          </button>
        </header>
        {error && <p role="alert">{error}</p>}
        {updated && (
          <>
            <section>
              {stats.map(([label, n, Icon, color]) => (
                <article key={label}>
                  <div className={color}>
                    <Icon />
                  </div>
                  {label}
                  <strong>{loading ? '…' : n}</strong>
                </article>
              ))}
            </section>
            <div className="tabs">
              {['Incidents', 'Services'].map((title, i) => (
                <button
                  key={title}
                  aria-pressed={catalog === !!i}
                  className={catalog === !!i ? 'selected' : ''}
                  onClick={() => toggle(!!i)}
                >
                  {title} <em>{i ? services.length : incidents.length}</em>
                </button>
              ))}
            </div>
            <div className="panel">
              {catalog ? (
                services.map((name) => (
                  <div className="service" key={name}>
                    <Server />
                    <span>{name}</span>
                    <aside>Active · {active.filter((i) => i.service === name).length}</aside>
                  </div>
                ))
              ) : (
                <>
                  <div className="tools">
                    <label className="search">
                      <Search />
                      <input
                        ref={searchInput}
                        aria-label="Search"
                        placeholder="Search incidents, services or owners"
                        value={query}
                        onChange={(e) => search(e.target.value)}
                      />
                    </label>
                    <Select
                      aria-label="Filter status"
                      items={['All statuses', ...stages]}
                      value={status}
                      onChange={(e) => filter(e.target.value)}
                    />
                    <Select
                      aria-label="Filter severity"
                      items={['All severities', ...levels]}
                      value={severity}
                      onChange={(e) => rank(e.target.value)}
                    />
                    {hasFilters && (
                      <button type="button" className="clear-filters" onClick={clearFilters}>
                        Clear filters
                      </button>
                    )}
                  </div>
                  <div className="line head">
                    <span>Incident / Service</span>
                    <span>Severity</span>
                    <span>Status</span>
                    <span>Owner</span>
                    <span>Updated</span>
                  </div>
                  {visible.map((i) => (
                    <button disabled={loading} key={i._id} className="line" onClick={() => edit(i)}>
                      <span>
                        {i.title}
                        <small>{i.service}</small>
                      </span>
                      <span>
                        <mark className={i.severity}>{i.severity}</mark>
                      </span>
                      <span className={i.status}>{i.status}</span>
                      <span>{i.owner}</span>
                      <time title={new Date(i.updatedAt).toLocaleString()}>
                        {new Date(i.updatedAt).toLocaleString('en-GB', {
                          day: 'numeric',
                          month: 'short',
                          hour: '2-digit',
                          minute: '2-digit',
                        })}
                      </time>
                      <ChevronRight />
                    </button>
                  ))}
                </>
              )}
              {!loading && (!services.length || (!catalog && !visible.length)) && (
                <p className="empty">
                  {!services.length
                    ? 'Add your first service to start tracking incidents.'
                    : incidents.length
                      ? 'No matching incidents. Try clearing the filters.'
                      : 'Create an incident to start tracking it.'}
                </p>
              )}
            </div>
          </>
        )}
      </main>
      {item && (
        <Editor item={item} services={services} close={() => edit(null)} refresh={refresh} />
      )}
    </>
  );
}
createRoot(document.getElementById('root')).render(<Desk />);
