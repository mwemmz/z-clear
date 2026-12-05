import { List, MagnifyingGlass } from '@phosphor-icons/react';
import { useState, type FormEvent, type RefObject } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { pageTitleFor } from '../app/navigation';
import { roleLabel, useWorkspace } from '../app/WorkspaceContext';
import { NotificationsBell } from './NotificationsBell';
import { initialsFromEmail } from './profile';
import { ThemeSwatches } from './ThemeSwatches';

/** Slim top bar: page title, search, and delivery outcomes. */
export function Topbar({
  menuOpen,
  menuButtonRef,
  onMenuOpen,
}: {
  menuOpen: boolean;
  menuButtonRef: RefObject<HTMLButtonElement | null>;
  onMenuOpen: () => void;
}) {
  const { user } = useWorkspace();
  const location = useLocation();
  const navigate = useNavigate();
  const [query, setQuery] = useState('');
  const page = pageTitleFor(location.pathname);
  const agencyHome =
    location.pathname === '/' && (user?.role === 'agency_owner' || user?.role === 'agent_staff');
  const importerHome = location.pathname === '/' && user?.role === 'client_viewer';
  const title = agencyHome ? 'Track operations' : importerHome ? 'Your case today' : page.title;
  const subtitle = agencyHome
    ? 'Every load from the border to final delivery — recorded by your agency.'
    : importerHome
      ? 'One case file. Your agency records each stage; there is no live ZRA status feed.'
      : null;

  function handleSearch(event: FormEvent<HTMLFormElement>): void {
    event.preventDefault();
    const trimmed = query.trim();
    // A typed client name must not end up in a shareable URL. Navigation state
    // stays in the browser history entry and is not persisted or logged.
    navigate('/cases', { state: { caseQuery: trimmed } });
  }

  return (
    <header className="shell__header topbar">
      <button
        ref={menuButtonRef}
        type="button"
        className="topbar__menu-button"
        aria-label="Open menu"
        aria-expanded={menuOpen}
        aria-controls="mobile-menu-drawer"
        data-testid="nav-toggle"
        onClick={onMenuOpen}
      >
        <List size={20} aria-hidden="true" />
      </button>

      <div className="topbar__place" aria-live="polite">
        <span className="topbar__title">
          {page.crumb ? <span className="topbar__crumb">{page.crumb} / </span> : null}
          <strong>{title}</strong>
        </span>
        {subtitle ? <span className="topbar__subtitle">{subtitle}</span> : null}
        {user ? (
          <span className="topbar__role" data-testid="role-badge">
            {roleLabel(user.role)}
          </span>
        ) : null}
      </div>

      <ThemeSwatches />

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
        {user ? (
          <span className="topbar__avatar" aria-hidden="true">
            {initialsFromEmail(user.email)}
          </span>
        ) : null}
      </div>
    </header>
  );
}
