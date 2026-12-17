import React from 'react';
import { SlidersHorizontal, Search, X } from 'lucide-react';
import Select from './Select.jsx';
import { stages, levels } from '../utils/constants.js';
export default function IncidentFilters({
  searchInput,
  query,
  search,
  status,
  filter,
  severity,
  rank,
  advanced,
  expand,
  extraCount,
  hasFilters,
  clearFilters,
  extra,
  setExtra,
  incidents,
  services,
}) {
  return (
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
        <button className="filters" aria-expanded={advanced} onClick={() => expand(!advanced)}>
          <SlidersHorizontal /> Filters {extraCount || ''}
        </button>
        {hasFilters && (
          <button type="button" className="clear-filters" onClick={clearFilters}>
            <X /> Clear filters
          </button>
        )}
      </div>
      {advanced && (
        <div className="advanced">
          {['owner', 'service', 'from', 'to'].map((field) => {
            const input = {
              value: extra[field] || '',
              onChange: (e) => setExtra({ ...extra, [field]: e.target.value }),
            };
            const options =
              field === 'owner' ? [...new Set(incidents.map((i) => i.owner))].sort() : services;
            return (
              <label key={field}>
                {
                  {
                    owner: 'Owner',
                    service: 'Service',
                    from: 'Created from',
                    to: 'Created through',
                  }[field]
                }
                {['from', 'to'].includes(field) ? (
                  <input type="date" {...input} />
                ) : (
                  <select {...input}>
                    <option value="">All</option>
                    {input.value && !options.includes(input.value) && (
                      <option>{input.value}</option>
                    )}
                    {options.map((value) => (
                      <option key={value}>{value}</option>
                    ))}
                  </select>
                )}
              </label>
            );
          })}
          {extra.from > extra.to && extra.to && (
            <p role="alert">Choose an end date on or after the start date.</p>
          )}
        </div>
      )}
    </>
  );
}
