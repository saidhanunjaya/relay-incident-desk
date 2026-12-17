import React, { useState, useEffect, useRef } from 'react';
import { createRoot } from 'react-dom/client';
import {
  Activity,
  ChartNoAxesCombined,
  Columns3,
  List,
  History,
  ChartPie,
  ListFilter,
  Cloud,
  Sun,
  Moon,
  ArrowDown,
  ArrowUp,
  ArrowUpDown,
  Layers,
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
import '@fontsource-variable/inter/index.css';
import './style.css';
import Analytics from './Analytics.jsx';
import Board from './Board';
import './views.css';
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
function Owner({ name }) {
  const initials = name
    .split(/\s+/)
    .slice(0, 2)
    .map((word) => Array.from(word)[0])
    .join('');
  const colors = ['blue', 'green', 'purple', 'gold'];
  return (
    <span className="owner">
      <span aria-hidden="true" className={'avatar ' + colors[name.charCodeAt(0) % colors.length]}>
        {initials.toUpperCase()}
      </span>
      {name}
    </span>
  );
}

function ThemeButton() {
  const [dark, setDark] = useState(() => {
    try {
      return localStorage.getItem('relay-theme') === 'dark';
    } catch {
      return false;
    }
  });
  useEffect(() => {
    document.documentElement.dataset.theme = dark ? 'dark' : 'light';
    try {
      localStorage.setItem('relay-theme', dark ? 'dark' : 'light');
    } catch {
      // The toggle still works when browser storage is disabled.
    }
  }, [dark]);
  return (
    <button
      className="theme"
      aria-label="Dark mode"
      aria-pressed={dark}
      title={dark ? 'Use light mode' : 'Use dark mode'}
      onClick={() => setDark(!dark)}
    >
      {dark ? <Sun /> : <Moon />}
    </button>
  );
}

function Insights({ incidents, severity, rank, edit, loading }) {
  const counts = levels.map((level) => incidents.filter((i) => i.severity === level).length);
  const recent = incidents
    .flatMap((item) => item.history.slice(-4).map((event) => ({ item, event })))
    .sort((a, b) => Date.parse(b.event.at) - Date.parse(a.event.at))
    .slice(0, 4);
  return (
    <aside className="insights" aria-label="Incident insights">
      <div className="panel breakdown">
        <h2>
          <ChartPie /> Severity breakdown
        </h2>
        <div className="distribution">
          <div className="donut">
            <svg viewBox="0 0 120 120" aria-hidden="true">
              <circle cx="60" cy="60" r="51" />
              {levels.map((level, index) => {
                if (!counts[index]) return null;
                const size = (counts[index] / incidents.length) * 100;
                const start =
                  (counts.slice(0, index).reduce((sum, n) => sum + n, 0) / incidents.length) * 100;
                return (
                  <circle
                    key={level}
                    className={level}
                    cx="60"
                    cy="60"
                    r="51"
                    pathLength="100"
                    strokeDasharray={`${size === 100 ? 100 : size - Math.min(1, size / 4)} 100`}
                    strokeDashoffset={-start}
                  />
                );
              })}
            </svg>
            <strong>{incidents.length}</strong>
            <small>Total</small>
          </div>
          <div className="legend">
            {levels.map((level, index) => (
              <button
                key={level}
                className={level}
                aria-pressed={severity === level}
                onClick={() => rank(severity === level ? 'All severities' : level)}
              >
                {level}
                <span>{counts[index]}</span>
              </button>
            ))}
          </div>
        </div>
      </div>
      <div className="panel timeline">
        <h2>
          <History /> Recent activity
        </h2>
        {!recent.length && <p>Incident updates will appear here.</p>}
        {recent.map(({ item, event }, index) => (
          <button
            key={item._id + '-' + index}
            className={item.severity}
            disabled={loading}
            onClick={() => edit(item)}
            title={item.title}
          >
            <span>{item.service}</span>
            <time>
              {new Date(event.at).toLocaleString('en-GB', {
                day: 'numeric',
                month: 'short',
                hour: '2-digit',
                minute: '2-digit',
              })}
            </time>
            <small>{item.title}</small>
            <small>{event.message}</small>
          </button>
        ))}
      </div>
    </aside>
  );
}

function Desk() {
  const [sort, setSort] = useState({ field: 'Updated', descending: true });
  function sortBy(field) {
    setSort({ field, descending: sort.field !== field || !sort.descending });
  }
  function sortButton(field) {
    const selected = sort.field === field;
    const Icon = !selected ? ArrowUpDown : sort.descending ? ArrowDown : ArrowUp;
    return (
      <button
        className="sort"
        onClick={() => sortBy(field)}
        aria-label={`Sort by ${field}, ${selected && sort.descending ? 'ascending' : 'descending'}`}
      >
        {field} <Icon />
      </button>
    );
  }
  const [data, setData] = useState({
    services: [],
    incidents: [],
  });
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);
  const [item, edit] = useState(null);
  const [query, search] = useState('');
  const searchInput = useRef(null);
  const queue = useRef(null);
  const [status, filter] = useState('All statuses');
  const [severity, rank] = useState('All severities');
  const [updated, setUpdated] = useState(null);
  const [page, navigate] = useState('Incidents');
  const [board, setBoard] = useState(false);
  const catalog = page === 'Services';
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
  const hasFilters =
    query.trim() !== '' || status !== 'All statuses' || severity !== 'All severities';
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
  visible.sort((a, b) => {
    const difference =
      sort.field === 'Severity'
        ? levels.indexOf(b.severity) - levels.indexOf(a.severity)
        : Date.parse(a.updatedAt) - Date.parse(b.updatedAt);
    return sort.descending ? -difference : difference;
  });
  const stats = [
    ['Active incidents', active.length, RadioTower, 'blue', incidents.length, 'total'],
    [
      'Critical active',
      active.filter((i) => i.severity === 'Critical').length,
      TriangleAlert,
      'red',
      active.length,
      'active',
    ],
    ['Affected services', affected.size, Server, 'purple', services.length, 'services'],
    [
      'Resolved',
      incidents.length - active.length,
      CheckCircle2,
      'green',
      incidents.length,
      'total',
    ],
  ];
  return (
    <>
      <nav>
        <header>
          <b>
            <Activity /> Relay
          </b>
          <div className="tabs">
            {[
              ['Incidents', Layers, incidents.length],
              ['Services', Server, services.length],
              ['Analytics', ChartNoAxesCombined],
            ].map(([title, Icon, count]) => (
              <button key={title} aria-pressed={page === title} onClick={() => navigate(title)}>
                <Icon />
                {title} {count !== undefined && <em>{updated ? count : '–'}</em>}
              </button>
            ))}
          </div>
          <aside>
            <Cloud />
            {demo ? 'Demo · temporary data' : 'Cloud operations'}
          </aside>
          <ThemeButton />
        </header>
      </nav>
      <main>
        <header className="heading">
          <svg
            className="waves"
            viewBox="0 0 960 200"
            preserveAspectRatio="none"
            aria-hidden="true"
          >
            {Array.from({ length: 29 }, (_, n) => (
              <path
                key={n}
                d={`M0 ${128 + n * 2} C180 180 234 ${12 + n * 6} 410 ${61 + n * 3}
                S610 ${180 - n * 4} 750 ${85 - n * 2} S935 ${75 + n * 3} 1020 120`}
              />
            ))}
          </svg>
          <div className="title">
            <h1>{page === 'Incidents' ? 'Incident overview' : page}</h1>
            <small role="status">
              {loading
                ? 'Loading dashboard…'
                : updated
                  ? 'Last synced at ' + updated.toLocaleTimeString('en-GB')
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
              {stats.map(([label, n, Icon, color, total, unit]) => (
                <article key={label} className={color}>
                  <div>
                    <Icon />
                    {label}
                  </div>
                  <strong>{loading ? '…' : n}</strong>
                  <small>
                    of {total} {unit}
                  </small>
                  <div className="meter" aria-hidden="true">
                    <span style={{ width: total ? `${(100 * n) / total}%` : 0 }} />
                  </div>
                </article>
              ))}
            </section>
            {page === 'Analytics' ? (
              <Analytics
                incidents={incidents}
                active={active}
                updated={updated}
                edit={edit}
                loading={loading}
              />
            ) : (
              <div className={catalog ? 'catalog' : board ? 'board-view' : 'workspace'}>
                <div className="panel records" ref={queue} tabIndex={-1}>
                  <header className="panel-title">
                    <h2>
                      {catalog ? <Server /> : <ListFilter />}
                      {catalog ? 'Service directory' : 'Incident queue'}
                    </h2>
                    <span>{catalog ? services.length : visible.length}</span>
                    {!catalog && (
                      <div className="switcher" role="group" aria-label="Incident view">
                        <button aria-pressed={!board} onClick={() => setBoard(false)}>
                          <List />
                          List
                        </button>
                        <button aria-pressed={board} onClick={() => setBoard(true)}>
                          <Columns3 />
                          Board
                        </button>
                      </div>
                    )}
                  </header>
                  {catalog ? (
                    services.map((name) => (
                      <div className="service" key={name}>
                        <Server />
                        <span>{name}</span>
                        <aside className={affected.has(name) ? 'Open' : 'Resolved'}>
                          {active.filter((i) => i.service === name).length} active
                        </aside>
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
                            <X /> Clear filters
                          </button>
                        )}
                      </div>
                      {board ? (
                        <Board stages={stages} incidents={visible} loading={loading} edit={edit} />
                      ) : (
                        <>
                          <div className="line head">
                            <span>Incident / Service</span>
                            {sortButton('Severity')}
                            <span>Status</span>
                            <span>Owner</span>
                            {sortButton('Updated')}
                          </div>
                          {visible.map((i) => (
                            <button
                              disabled={loading}
                              key={i._id}
                              className="line"
                              onClick={() => edit(i)}
                            >
                              <span>
                                {i.title}
                                <small>
                                  <Server />
                                  {i.service}
                                </small>
                              </span>
                              <span>
                                <mark className={i.severity}>{i.severity}</mark>
                              </span>
                              <span className={'state ' + i.status}>{i.status}</span>
                              <Owner name={i.owner} />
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
                      {visible.length > 0 && (
                        <div className="count" role="status">
                          Showing {visible.length} of {incidents.length}{' '}
                          {incidents.length === 1 ? 'incident' : 'incidents'}
                        </div>
                      )}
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
                {!catalog && !board && (
                  <Insights
                    incidents={incidents}
                    severity={severity}
                    rank={(level) => {
                      rank(level);
                      if (window.matchMedia('(max-width: 1190px)').matches) {
                        queue.current.focus({ preventScroll: true });
                        queue.current.scrollIntoView({ block: 'start' });
                      }
                    }}
                    edit={edit}
                    loading={loading}
                  />
                )}
              </div>
            )}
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
