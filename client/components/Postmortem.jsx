import React, { useState } from 'react';
import { clock, timing } from '../utils/operations.js';
import './postmortem.css';

export default function Postmortem({ item, back }) {
  const [notes, setNotes] = useState({ 'Root cause': '', Resolution: '', 'Preventive action': '' });
  const time = timing(item);
  return (
    <form
      className="report"
      onSubmit={(e) => {
        e.preventDefault();
        window.print();
      }}
    >
      <header>
        <h2>Incident postmortem</h2>
        <button type="button" onClick={back}>
          Back
        </button>
      </header>
      <small className="hint">
        Uses the saved incident. Report notes stay in this preview only. Choose Save as PDF in the
        print dialog.
      </small>
      <h3>{item.title}</h3>
      <div>
        {item.service} · {item.severity} · Assigned to {item.owner}
      </div>
      <div>
        {time
          ? 'Time to resolution ' +
            clock(time.elapsed) +
            ' · SLA ' +
            (time.remaining >= 0 ? 'met' : 'missed')
          : 'Resolution time and SLA unavailable'}
      </div>
      {Object.entries(notes).map(([label, value]) => (
        <label key={label}>
          {label}
          <textarea
            required
            rows="3"
            value={value}
            onChange={(e) => setNotes({ ...notes, [label]: e.target.value })}
          />
          <span className="printed">{value}</span>
        </label>
      ))}
      <h3>Timeline</h3>
      {item.history.map((entry, i) => (
        <div key={i}>
          <time>{new Date(entry.at).toLocaleString()}</time>
          <div>{entry.message}</div>
        </div>
      ))}
      <button className="primary" disabled={Object.values(notes).some((value) => !value.trim())}>
        Print / Save PDF
      </button>
    </form>
  );
}
