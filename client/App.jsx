import React, { useState, useEffect, useRef } from 'react';
import {
  Download,
  ChartNoAxesCombined,
  Columns3,
  List,
  History,
  ListFilter,
  Layers,
  Plus,
  RefreshCw,
  X,
  Server,
  CheckCircle2,
} from 'lucide-react';
import IncidentEditor from './components/IncidentEditor.jsx';
import Insights from './components/Insights.jsx';
import Header from './components/Header.jsx';
import Sidebar from './components/Sidebar.jsx';
import MetricCards from './components/MetricCards.jsx';
import IncidentFilters from './components/IncidentFilters.jsx';
import IncidentTable from './components/IncidentTable.jsx';
import api from './services/api.js';
import { stages, levels } from './utils/constants.js';
import Analytics from './Analytics.jsx';
import Board from './Board';
import './views.css';
import './operations.css';
import useDesk from './hooks/useDesk';
import { Services, Palette, Notifications, ActivityLog } from './Operations.jsx';
import { exportRows, matches } from './utils/operations.js';
export default function App() {
  const [sort, setSort] = useState({ field: 'Updated', descending: true });
  const { data, loading, updated, error, refresh, saved, toast, notify } = useDesk(api);
  const [collapsed, collapse] = useState(() => window.innerWidth <= 1050);
  const [overlay, show] = useState('');
  const [extra, setExtra] = useState({});
  const [advanced, expand] = useState(false);
  const [item, edit] = useState(null);
  const [query, search] = useState('');
  const searchInput = useRef(null);
  const queue = useRef(null);
  const [status, filter] = useState('All statuses');
  const [severity, rank] = useState('All severities');
  const [page, navigate] = useState('Incidents');
  const [board, setBoard] = useState(false);
  const catalog = page === 'Services';
  const { services, incidents, demo } = data;
  const pages = [
    ['Incidents', Layers, incidents.length],
    ['Services', Server, services.length],
    ['Analytics', ChartNoAxesCombined],
    ['Activity', History],
  ];
  const create = () => edit(services.length ? {} : 'service');
  useEffect(() => {
    function shortcut(event) {
      if (item || overlay || !updated || event.repeat) return;
      const key = event.key.toLowerCase();
      if ((event.ctrlKey || event.metaKey) && key === 'k') {
        event.preventDefault();
        show('search');
      } else if (event.altKey && key === 'n') {
        event.preventDefault();
        create();
      }
    }
    window.addEventListener('keydown', shortcut);
    return () => window.removeEventListener('keydown', shortcut);
  }, [item, overlay, updated, services]);
  const active = incidents.filter((i) => i.status !== 'Resolved');
  const affected = new Set(active.map((i) => i.service));
  const extraCount = Object.values(extra).filter(Boolean).length;
  const hasFilters =
    extraCount > 0 ||
    query.trim() !== '' ||
    status !== 'All statuses' ||
    severity !== 'All severities';
  function clearFilters() {
    search('');
    filter('All statuses');
    rank('All severities');
    setExtra({});
    searchInput.current?.focus();
  }
  function inspect(name) {
    clearFilters();
    setExtra({ service: name });
    expand(true);
    navigate('Incidents');
  }

  const visible = incidents.filter(
    (i) =>
      matches(i, extra) &&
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
  return (
    <div className={collapsed ? 'shell compact' : 'shell'}>
      <Header
        collapsed={collapsed}
        collapse={collapse}
        updated={updated}
        show={show}
        demo={demo}
        active={active}
      />
      <Sidebar
        pages={pages}
        page={page}
        navigate={navigate}
        collapse={collapse}
        updated={updated}
      />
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
            onClick={() => refresh()}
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
        {!updated && loading && (
          <div className="skeleton" aria-hidden="true">
            <div />
            <div />
            <div />
          </div>
        )}
        {updated && (
          <>
            <MetricCards
              active={active}
              affected={affected}
              incidents={incidents}
              services={services}
              loading={loading}
            />
            {page === 'Activity' ? (
              <ActivityLog incidents={incidents} edit={edit} />
            ) : page === 'Analytics' ? (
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
                      <button
                        className="export"
                        disabled={!visible.length}
                        onClick={() => {
                          exportRows(visible);
                          notify('CSV download requested');
                        }}
                      >
                        <Download /> CSV
                      </button>
                    )}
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
                    <Services services={services} active={active} inspect={inspect} />
                  ) : (
                    <>
                      <IncidentFilters
                        searchInput={searchInput}
                        query={query}
                        search={search}
                        status={status}
                        filter={filter}
                        severity={severity}
                        rank={rank}
                        advanced={advanced}
                        expand={expand}
                        extraCount={extraCount}
                        hasFilters={hasFilters}
                        clearFilters={clearFilters}
                        extra={extra}
                        setExtra={setExtra}
                        incidents={incidents}
                        services={services}
                      />
                      {board ? (
                        <Board stages={stages} incidents={visible} loading={loading} edit={edit} />
                      ) : (
                        <IncidentTable
                          visible={visible}
                          loading={loading}
                          edit={edit}
                          sort={sort}
                          setSort={setSort}
                        />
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
        <IncidentEditor
          item={item}
          services={services}
          close={() => edit(null)}
          saved={saved}
          current={incidents.find((i) => i._id === item._id)}
        />
      )}
      {toast && (
        <div className="toast" role="status">
          <CheckCircle2 />
          {toast}
          <button aria-label="Dismiss" onClick={() => notify('')}>
            <X />
          </button>
        </div>
      )}
      {overlay === 'alerts' && (
        <Notifications close={() => show('')} incidents={incidents} edit={edit} />
      )}
      {overlay === 'search' && (
        <Palette
          close={() => show('')}
          actions={[
            { label: services.length ? 'New incident' : 'Register first service', run: create },
            { label: 'Add service', run: () => edit('service') },
            ...pages.map(([title]) => ({ label: 'Go to ' + title, run: () => navigate(title) })),
            {
              label: 'Open incident board',
              run: () => {
                navigate('Incidents');
                setBoard(true);
              },
            },
            ...services.map((name) => ({ label: 'Service · ' + name, run: () => inspect(name) })),
            ...incidents.map((i) => ({
              label: i.title + ' · ' + i.service + ' · ' + i.owner,
              run: () => edit(i),
            })),
          ]}
        />
      )}
    </div>
  );
}
