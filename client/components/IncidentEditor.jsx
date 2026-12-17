import React, { useState } from 'react';
import { X, Trash2 } from 'lucide-react';
import api from '../services/api.js';
import Postmortem from './Postmortem.jsx';
import Select from './Select.jsx';
import { stages, levels } from '../utils/constants.js';
import { Deadline } from '../Operations.jsx';
export default function IncidentEditor({ item, services, close, saved, current }) {
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const service = item === 'service';
  const existing = !!item._id;
  const [report, showReport] = useState(false);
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
      await saved(
        remove
          ? 'Incident deleted'
          : service
            ? 'Service added'
            : existing
              ? 'Incident updated'
              : 'Incident created',
      );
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
      className="drawer"
      aria-labelledby="editor-title"
      ref={(node) => {
        if (node && !node.open) {
          node.showModal();
          node.querySelector('input')?.focus();
        }
      }}
      onCancel={(e) => (busy ? e.preventDefault() : close())}
    >
      <form hidden={report} onSubmit={save}>
        <header>
          <h2 id="editor-title">
            {service ? 'Add service' : existing ? 'Update incident' : 'New incident'}
          </h2>
          <button type="button" disabled={busy} aria-label="Close" onClick={close}>
            <X />
          </button>
        </header>
        {existing && (
          <>
            <div className="summary">
              <span>Opened {new Date(item.createdAt).toLocaleString()}</span>
              <Deadline expanded item={item} />
            </div>
            {current?.revision !== item.revision && (
              <p role="alert">
                This incident changed in another session. Copy your note and reopen the latest
                version.
              </p>
            )}
          </>
        )}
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
                  <Select
                    name="status"
                    items={stages}
                    defaultValue={item.proposedStatus || item.status}
                  />
                </label>
                <label>
                  Update note
                  <input name="note" required maxLength={300} placeholder="What changed?" />
                </label>
                <details className="history" open>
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
        {item.status === 'Resolved' && current?.revision === item.revision && (
          <button type="button" disabled={busy} onClick={() => showReport(true)}>
            Generate postmortem
          </button>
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
      {report && <Postmortem item={item} back={() => showReport(false)} />}
    </dialog>
  );
}
