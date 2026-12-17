import React from 'react';
import { Server, CheckCircle2, TriangleAlert, RadioTower } from 'lucide-react';
export default function MetricCards({ active, affected, incidents, services, loading }) {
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
    </>
  );
}
