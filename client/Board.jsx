import React, { useState } from 'react';
import { Deadline } from './Operations.jsx';
import { GripVertical, Server, UserRound } from 'lucide-react';

export default function Board({ stages, incidents, edit, loading }) {
  const [dragged, drag] = useState(null);
  const [target, highlight] = useState(null);
  function reset() {
    drag(null);
    highlight(null);
  }
  if (!incidents.length) return null;
  return (
    <div className="board">
      <p>Open a card or drag it to a new status. Add a note and save to confirm.</p>
      {stages.map((stage) => {
        const cards = incidents.filter((item) => item.status === stage);
        const canMove = !loading && dragged && stage !== dragged.status;
        return (
          <div
            key={stage}
            className={'lane ' + stage + (target === stage ? ' destination' : '')}
            onDragOver={(event) => {
              if (canMove) {
                event.preventDefault();
                highlight(stage);
              }
            }}
            onDragLeave={(event) => {
              if (!event.currentTarget.contains(event.relatedTarget)) highlight(null);
            }}
            onDrop={(event) => {
              event.preventDefault();
              if (canMove) edit({ ...dragged, proposedStatus: stage });
              reset();
            }}
          >
            <header>
              <span className="state">{stage}</span>
              <span>{cards.length}</span>
            </header>
            {cards.map((item) => (
              <button
                key={item._id}
                className="ticket"
                disabled={loading}
                draggable={!loading}
                onDragStart={(event) => {
                  event.dataTransfer.effectAllowed = 'move';
                  event.dataTransfer.setData('application/x-relay', item._id);
                  drag(item);
                }}
                onDragEnd={reset}
                onClick={() => edit(item)}
              >
                <span>
                  <mark className={item.severity}>{item.severity}</mark>
                  <GripVertical />
                </span>
                {item.title}
                <small>
                  <Server />
                  {item.service}
                </small>
                <Deadline item={item} />
                <span className="assignment">
                  <UserRound />
                  {item.owner}
                  <time title={new Date(item.updatedAt).toLocaleString()}>
                    {new Date(item.updatedAt).toLocaleString('en-GB', {
                      day: 'numeric',
                      month: 'short',
                      hour: '2-digit',
                      minute: '2-digit',
                    })}
                  </time>
                </span>
              </button>
            ))}
            {!cards.length && <p>No matching incidents</p>}
          </div>
        );
      })}
    </div>
  );
}
