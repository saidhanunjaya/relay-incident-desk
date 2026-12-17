import ThemeButton from './ThemeButton.jsx';
import React from 'react';
import { Activity, Bell, PanelLeft, Cloud, Search } from 'lucide-react';
export default function Header({ collapsed, collapse, updated, show, demo, active }) {
  return (
    <>
      <nav className="topbar">
        <header>
          <button
            className="collapse"
            aria-label="Toggle sidebar"
            aria-expanded={!collapsed}
            onClick={() => collapse(!collapsed)}
          >
            <PanelLeft />
          </button>
          <b>
            <Activity /> Relay
          </b>
          <button
            className="launcher"
            disabled={!updated}
            aria-label="Quick actions"
            onClick={() => show('search')}
          >
            <Search />
            <span>Search or run a command</span>
            <kbd>Ctrl K</kbd>
          </button>
          <aside>
            <Cloud />
            {demo ? 'Demo · temporary data' : 'Cloud operations'}
          </aside>
          <button
            className="bell"
            disabled={!updated}
            aria-label="Notifications"
            onClick={() => show('alerts')}
          >
            <Bell />
            {active.some((i) => i.severity === 'Critical') && <i />}
          </button>
          <ThemeButton />
        </header>
      </nav>
    </>
  );
}
