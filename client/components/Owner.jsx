import React from 'react';
export default function Owner({ name }) {
  const initials = name
    .split(/\s+/)
    .slice(0, 2)
    .map((word) => Array.from(word)[0])
    .join('');
  const colors = ['blue', 'green', 'purple', 'gold'];
  return (
    <span className="owner">
      <span aria-hidden="true" className={'avatar ' + colors[name.charCodeAt(0) % colors.length]}>
        {initials.toUpperCase()}
      </span>
      {name}
    </span>
  );
}
