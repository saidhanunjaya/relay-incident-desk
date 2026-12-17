import React from 'react';
export default function Sidebar({ pages, page, navigate, collapse, updated }) {
  return (
    <>
      <nav className="rail" aria-label="Workspace">
        {pages.map(([title, Icon, count]) => (
          <button
            key={title}
            title={title}
            aria-label={title}
            aria-pressed={page === title}
            onClick={() => {
              navigate(title);
              if (window.innerWidth <= 1050) collapse(true);
              window.scrollTo(0, 0);
            }}
          >
            <Icon />
            <span>{title}</span>
            {count !== undefined && <em>{updated ? count : '–'}</em>}
          </button>
        ))}
      </nav>
    </>
  );
}
