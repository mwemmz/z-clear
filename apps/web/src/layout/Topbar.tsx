import { MagnifyingGlass } from '@phosphor-icons/react';
import { IconSearch } from '@tabler/icons-react';
import { useEffect, useRef, useState, type FormEvent } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { pageTitleFor } from '../app/navigation';
import { useWorkspace } from '../app/WorkspaceContext';
import { DemoTag } from './DemoTag';
import { NotificationsBell } from './NotificationsBell';
import { UserMenu } from './UserMenu';

/** Slim top bar: place, search, delivery outcomes, account. No mode chrome. */
export function Topbar({
  portLink = false,
  phone = false,
}: {
  portLink?: boolean;
  phone?: boolean;
}) {
  const { sampleRole } = useWorkspace();
  const location = useLocation();
  const navigate = useNavigate();
  const [query, setQuery] = useState('');
  const search = useRef<HTMLInputElement>(null);
  const page = pageTitleFor(location.pathname);
  const path = location.pathname;

  useEffect(() => {
    if (!portLink || phone) return;
    function focusSearch(event: KeyboardEvent) {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'k') {
        event.preventDefault();
        search.current?.focus();
      }
    }
    window.addEventListener('keydown', focusSearch);
    return () => window.removeEventListener('keydown', focusSearch);
  }, [phone, portLink]);

  function handleSearch(event: FormEvent<HTMLFormElement>): void {
    event.preventDefault();
    const trimmed = query.trim();
    // A typed client name must not end up in a shareable URL. Navigation state
    // stays in the browser history entry and is not persisted or logged.
    navigate('/cases', { state: { caseQuery: trimmed } });
  }

  if (portLink) {
    const heading =
      path === '/'
        ? 'Clearance desk'
        : ['Overview', 'Case details'].includes(page.title)
          ? 'Case file'
          : page.title === 'Review'
            ? 'Draft review'
            : page.title;
    const crumb =
      heading === 'Clearance desk' || heading === 'Case file'
        ? 'Workspace'
        : 'Workspace / Case file';
    return (
      <header className="shell__header topbar portlink-topbar">
        <h1 className="portlink-topbar__brand">PortLink</h1>
        <span className="topbar__place portlink-topbar__place" aria-live="polite">
          {crumb} / <strong>{heading}</strong>
        </span>
        <DemoTag sample={Boolean(sampleRole)} label="Sample workspace" />
        <form
          className="topbar__search portlink-topbar__search"
          role="search"
          onSubmit={handleSearch}
        >
          <label className="sr-only" htmlFor="global-case-search">
            Search cases
          </label>
          <IconSearch size={20} stroke={1.65} aria-hidden="true" />
          <input
            id="global-case-search"
            ref={search}
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Search cases"
          />
          <kbd className="portlink-mono">Ctrl K</kbd>
        </form>
        <div className="shell__actions topbar__actions portlink-topbar__actions">
          <NotificationsBell />
          {phone ? (
            <div className="portlink-topbar__account">
              <UserMenu />
            </div>
          ) : null}
        </div>
      </header>
    );
  }

  return (
    <header className="shell__header topbar">
      <div className="app-brand">
        <span className="app-mark" aria-hidden="true">
          Z
        </span>
        <h1 className="app-brand__name">Z Clear</h1>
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
