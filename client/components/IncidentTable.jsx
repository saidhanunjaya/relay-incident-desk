import React from 'react';
import { ArrowDown, ArrowUp, ArrowUpDown, ChevronRight, Server } from 'lucide-react';
import Owner from './Owner.jsx';
import { Deadline } from '../Operations.jsx';
export default function IncidentTable({ visible, loading, edit, sort, setSort }) {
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
  return (
    <>
      <div className="line head">
        <span>Incident / Service</span>
        {sortButton('Severity')}
        <span>Status</span>
        <span>Owner</span>
        {sortButton('Updated')}
      </div>
      {visible.map((i) => (
        <button disabled={loading} key={i._id} className="line" onClick={() => edit(i)}>
          <span>
            {i.title}
            <small>
              <Server />
              {i.service}
            </small>
          </span>
          <span>
            <mark className={i.severity}>{i.severity}</mark>
            <Deadline item={i} />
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
  );
}
