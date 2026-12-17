import React, { useState } from 'react';
import { Performance } from './Operations.jsx';
import { Activity, Server, UsersRound, ChevronRight } from 'lucide-react';
import { dailyActivity, groupByField } from './utils/analytics.js';

function ActivityChart({ incidents, updated }) {
  const [days, setDays] = useState(7);
  const [selected, select] = useState(null);
  const series = dailyActivity(incidents, updated, days);
  const peak = Math.max(1, ...series.map((d) => d.opened + d.updates));
  const detail = series[selected];
  const opened = series.reduce((sum, day) => sum + day.opened, 0);
  const updates = series.reduce((sum, day) => sum + day.updates, 0);
  return (
    <div className="panel trend">
      <header>
        <h2>
          <Activity /> Incident activity
        </h2>
        <div className="switcher" role="group" aria-label="Time range">
          {[7, 14, 30].map((n) => (
            <button
              key={n}
              aria-pressed={days === n}
              onClick={() => {
                setDays(n);
                select(null);
              }}
            >
              {n} days
            </button>
          ))}
        </div>
      </header>
      <div className="chart-key">
        <span>
          Opened <bdi>{opened}</bdi>
        </span>
        <span>
          Updates <bdi>{updates}</bdi>
        </span>
      </div>
      <div className="plot">
        {series.map(({ date, opened, updates }, index) => {
          const label = date.toLocaleDateString('en-GB', { day: 'numeric', month: 'short' });
          return (
            <button
              key={date.toDateString()}
              aria-label={`${label}, ${opened} opened, ${updates} updates`}
              aria-pressed={index === selected}
              onClick={() => select(selected === index ? null : index)}
            >
              <span className="bar-stack">
                <span className="bar-total">{opened + updates || ''}</span>
                {updates > 0 && (
                  <span className="updates" style={{ height: (updates / peak) * 100 + '%' }} />
                )}
                <span className="opened" style={{ height: (opened / peak) * 100 + '%' }} />
              </span>
              <time>{index % Math.ceil(days / 7) === 0 ? date.getDate() : ''}</time>
            </button>
          );
        })}
      </div>
      <small role="status">
        {detail
          ? `${detail.date.toDateString()} · Opened ${detail.opened} · Updates ${detail.updates}`
          : `${series[0].date.toDateString()} – ${updated.toDateString()} · Select a day for details`}
      </small>
    </div>
  );
}

function Breakdown({ field, active, edit, loading }) {
  const groups = groupByField(active, field);
  return (
    <div className="panel ranking">
      <h2>
        {field === 'owner' ? (
          <>
            <UsersRound /> Owner workload
          </>
        ) : (
          <>
            <Server /> Service impact
          </>
        )}
      </h2>
      <small>Active incidents now</small>
      {!groups.length && <p>No active incidents.</p>}
      {groups.map(([name, items]) => (
        <details key={name}>
          <summary>
            <ChevronRight />
            {name}
            <span className="share">
              <span style={{ width: (100 * items.length) / active.length + '%' }} />
            </span>
            {items.length}
          </summary>
          {items.map((item) => (
            <button key={item._id} disabled={loading} onClick={() => edit(item)}>
              <mark className={item.severity}>{item.severity}</mark>
              {item.title}
              <ChevronRight />
            </button>
          ))}
        </details>
      ))}
    </div>
  );
}

export default function Analytics({ incidents, updated, ...props }) {
  return (
    <div className="analytics">
      <Performance incidents={incidents} />
      <ActivityChart incidents={incidents} updated={updated} />
      <Breakdown field="service" {...props} />
      <Breakdown field="owner" {...props} />
    </div>
  );
}
