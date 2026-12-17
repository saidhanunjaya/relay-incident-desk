import React, { useState, useEffect, useRef, useSyncExternalStore } from 'react';
import { Bell, ChevronRight, Search, Server, Timer, X, History, CheckCircle2 } from 'lucide-react';
import { clock, health, performanceStats, targets, timing } from './operations';

// All mounted countdowns share one timer.
const listeners = new Set();
let tick;
function subscribe(listener) {
  listeners.add(listener);
  if (listeners.size === 1) {
    timestamp = Date.now();
    tick = setInterval(() => {
      timestamp = Date.now();
      listeners.forEach((fn) => fn());
    }, 1000);
  }
  return () => {
    listeners.delete(listener);
    if (!listeners.size) clearInterval(tick);
  };
}
let timestamp = Date.now();
function useClock() {
  return useSyncExternalStore(subscribe, () => timestamp);
}

export function Deadline({ item, expanded = false }) {
  const now = useClock();
  const time = timing(item, now);
  const closed = item.status === 'Resolved';
  const late = time?.remaining < 0;
  const target = targets[item.severity] + 'h target';
  return (
    <span className="deadline" title={target}>
      {time ? (
        <>
          {expanded && (
            <span>
              Duration {clock(time.elapsed)} · {target}
            </span>
          )}
          <span className={late ? 'red' : closed ? 'green' : 'blue'}>
            <Timer />
            {closed
              ? late
                ? 'SLA missed'
                : 'SLA met'
              : clock(time.remaining) + (late ? ' overdue' : ' left')}
          </span>
        </>
      ) : expanded ? (
        'Resolution time unavailable'
      ) : (
        'SLA unavailable'
      )}
    </span>
  );
}

export function Performance({ incidents }) {
  const { mean, met, count } = performanceStats(incidents);
  return (
    <div className="panel performance">
      <div>
        <small>Mean time to resolution</small>
        <strong>{count ? clock(mean) : '—'}</strong>
      </div>
      <div>
        <small>Resolved within SLA</small>
        <strong>{count ? Math.round((100 * met) / count) + '%' : '—'}</strong>
        <small>
          {met} of {count} timed resolutions
        </small>
      </div>
      <div>
        <h2>
          <Timer />
          Resolution targets
        </h2>
        <p>
          {Object.entries(targets).map(([name, hours]) => (
            <mark className={name} key={name}>
              {name} {hours}h
            </mark>
          ))}
        </p>
        <small>
          Example targets from creation, using current severity. Reopening keeps the original start
          time.
        </small>
      </div>
    </div>
  );
}

export function Services({ services, active, inspect }) {
  return (
    <div className="health-grid">
      {services.map((name) => {
        const items = active.filter((i) => i.service === name);
        const state = health(items);
        return (
          <button className="health" key={name} onClick={() => inspect(name)}>
            <span>
              <Server />
              {name}
              <ChevronRight />
            </span>
            <span
              className={
                'state ' + (state === 'Critical' ? 'red' : items.length ? 'gold' : 'green')
              }
            >
              {state}
            </span>
            <small>
              {items.length} active · {items.filter((i) => i.severity === 'Critical').length}{' '}
              critical
            </small>
          </button>
        );
      })}
    </div>
  );
}

export function ActivityLog({ incidents, edit }) {
  const events = incidents
    .flatMap((item) => item.history.map((event, index) => ({ item, event, index })))
    .sort((a, b) => Date.parse(b.event.at) - Date.parse(a.event.at));
  return (
    <div className="panel log">
      <h2>
        <History />
        Incident history
      </h2>
      {!events.length && <p>No updates yet.</p>}
      {events.map(({ item, event, index }) => (
        <button key={item._id + index} onClick={() => edit(item)}>
          <time>{new Date(event.at).toLocaleString()}</time>
          <span>
            {item.title}
            <small>{event.message}</small>
          </span>
          <ChevronRight />
        </button>
      ))}
    </div>
  );
}

export function Modal({ name, close, children }) {
  const ref = useRef(null);
  useEffect(() => {
    ref.current.showModal();
    ref.current.querySelector('input')?.focus();
  }, []);
  return (
    <dialog className="overlay" ref={ref} aria-label={name} onCancel={close}>
      <header>
        <h2>{name}</h2>
        <button onClick={close} aria-label="Close">
          <X />
        </button>
      </header>
      {children}
    </dialog>
  );
}

export function Palette({ close, actions }) {
  const [query, setQuery] = useState('');
  const [index, select] = useState(0);
  const results = actions.filter((a) => a.label.toLowerCase().includes(query.trim().toLowerCase()));
  const current = Math.min(index, results.length - 1);
  function run(action) {
    if (action) {
      close();
      action.run();
    }
  }
  return (
    <Modal name="Quick actions" close={close}>
      <label className="command-search">
        <Search />
        <input
          aria-label="Search commands"
          placeholder="Find incidents, services or actions"
          value={query}
          onChange={(e) => {
            setQuery(e.target.value);
            select(0);
          }}
          onKeyDown={(e) => {
            if (e.key === 'Enter') {
              e.preventDefault();
              run(results[current]);
            }
            if (['ArrowUp', 'ArrowDown'].includes(e.key) && results.length) {
              e.preventDefault();
              const next =
                (current + (e.key === 'ArrowUp' ? -1 : 1) + results.length) % results.length;
              select(next);
              e.currentTarget
                .closest('dialog')
                .querySelectorAll('.choice')
                [next].scrollIntoView({ block: 'nearest' });
            }
          }}
        />
      </label>
      {!results.length && <p>No matching actions</p>}
      {results.map((action, i) => (
        <button
          key={i}
          className={'choice ' + (current === i ? 'highlight' : '')}
          onClick={() => run(action)}
        >
          {action.label}
          <ChevronRight />
        </button>
      ))}
      <small>Ctrl / ⌘ + K · Quick actions &nbsp; Alt + N · New incident &nbsp; Esc · Close</small>
    </Modal>
  );
}

export function Notifications({ close, incidents, edit }) {
  const now = useClock();
  const urgent = incidents.filter(
    (item) =>
      item.status !== 'Resolved' &&
      (item.severity === 'Critical' || timing(item, now).remaining < 0),
  );
  return (
    <Modal name="Notifications" close={close}>
      <h3>
        <Bell /> Critical or overdue
      </h3>
      {!urgent.length && <p>No active alerts.</p>}
      {urgent.map((item) => (
        <button
          className="choice"
          key={item._id}
          onClick={() => {
            close();
            edit(item);
          }}
        >
          {item.title}
          <Deadline item={item} />
        </button>
      ))}
      <h3>
        <CheckCircle2 /> Latest updates
      </h3>
      {incidents.slice(0, 5).map((item) => (
        <button
          className="choice"
          key={item._id}
          onClick={() => {
            close();
            edit(item);
          }}
        >
          <span>
            {item.title}
            <small>{item.history.at(-1)?.message}</small>
            <small>{new Date(item.updatedAt).toLocaleString()}</small>
          </span>
          <ChevronRight />
        </button>
      ))}
    </Modal>
  );
}
