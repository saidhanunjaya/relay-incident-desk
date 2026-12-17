import React from 'react';
import { History, ChartPie } from 'lucide-react';
import { levels } from '../utils/constants.js';
export default function Insights({ incidents, severity, rank, edit, loading }) {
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
