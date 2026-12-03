import { MagnifyingGlass } from '@phosphor-icons/react';
import { useState, type FormEvent } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { pageTitleFor } from '../app/navigation';
import { useWorkspace } from '../app/WorkspaceContext';
import { DemoTag } from './DemoTag';
import { NotificationsBell } from './NotificationsBell';
import { UserMenu } from './UserMenu';

/** Slim top bar: place, search, delivery outcomes, account. No mode chrome. */
export function Topbar() {
  const { sampleRole } = useWorkspace();
  const location = useLocation();
  const navigate = useNavigate();
  const [query, setQuery] = useState('');
  const page = pageTitleFor(location.pathname);

  function handleSearch(event: FormEvent<HTMLFormElement>): void {
    event.preventDefault();
    const trimmed = query.trim();
    // A typed client name must not end up in a shareable URL. Navigation state
    // stays in the browser history entry and is not persisted or logged.
    navigate('/cases', { state: { caseQuery: trimmed } });
  }

  return (
    <header className="shell__header topbar">
      <div className="app-brand">
        <span className="app-mark" aria-hidden="true">
          P
        </span>
        <h1 className="app-brand__name">Portlink</h1>
        <DemoTag sample={Boolean(sampleRole)} />
      </div>

      <div className="topbar__place" aria-live="polite">
        {page.crumb ? <span className="topbar__crumb">{page.crumb} / </span> : null}
        <strong>{page.title}</strong>
      </div>

      <form className="topbar__search" role="search" onSubmit={handleSearch}>
        <label className="sr-only" htmlFor="global-case-search">
          Search cases
        </label>
        <MagnifyingGlass size={20} aria-hidden="true" />
        <input
          id="global-case-search"
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          placeholder="Search cases"
        />
      </form>

      <div className="shell__actions topbar__actions">
        <NotificationsBell />
        <UserMenu />
      </div>
    </header>
  );
}
