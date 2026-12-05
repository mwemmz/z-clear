import { CaretLeft, CaretRight, SignOut, Wrench } from '@phosphor-icons/react';
import { useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { isCurrentNav, navItemsFor } from '../app/navigation';
import { roleLabel, useWorkspace } from '../app/WorkspaceContext';
import { displayNameFromEmail, initialsFromEmail } from './profile';

/** Flat primary navigation with the signed-in profile on top. */
export function Sidebar() {
  const { user, sampleRole, setDemoToolsOpen, signOut } = useWorkspace();
  const navigate = useNavigate();
  const location = useLocation();
  const items = navItemsFor(user?.role);
  const [expanded, setExpanded] = useState(() => {
    try {
      return localStorage.getItem('zclear-rail') !== 'collapsed';
    } catch {
      return true;
    }
  });
  const toggle = () => {
    setExpanded((value) => {
      try {
        localStorage.setItem('zclear-rail', value ? 'collapsed' : 'expanded');
      } catch {
        /* storage unavailable: the menu still toggles for this visit */
      }
      return !value;
    });
  };

  return (
    <aside
      className="app-rail"
      data-testid="app-rail"
      data-expanded={expanded}
      aria-label="Primary navigation"
    >
      <div className="app-rail__brand">
        <span className="app-rail__mark" aria-hidden="true">
          P
        </span>
        <b className="app-rail__wordmark" aria-hidden="true">
          Portlink
        </b>
        <button
          type="button"
          className="app-rail__toggle"
          aria-label={expanded ? 'Collapse menu' : 'Expand menu'}
          aria-expanded={expanded}
          onClick={toggle}
        >
          {expanded ? (
            <CaretLeft size={16} weight="bold" aria-hidden="true" />
          ) : (
            <CaretRight size={16} weight="bold" aria-hidden="true" />
          )}
        </button>
      </div>
      {user ? (
        <button
          type="button"
          className="app-rail__profile"
          data-testid="rail-profile"
          aria-label={`Profile: ${user.email}`}
          onClick={() => navigate('/settings')}
        >
          <span className="app-rail__avatar" aria-hidden="true">
            {initialsFromEmail(user.email)}
          </span>
          <span className="app-rail__who app-rail__label">
            <strong>{displayNameFromEmail(user.email)}</strong>
            <small>{user.email}</small>
            <small className="app-rail__role">{roleLabel(user.role)}</small>
          </span>
        </button>
      ) : null}

      <nav className="app-rail__nav" aria-label="Workspace sections">
        {items.map((item) => {
          const current = isCurrentNav(location.pathname, item);
          return (
            <button
              key={item.label}
              type="button"
              aria-label={item.label}
              aria-current={current ? 'page' : undefined}
              onClick={() => navigate(item.path)}
            >
              <span className="app-rail__icon" aria-hidden="true">
                {item.icon}
              </span>
              <span className="app-rail__label">{item.label}</span>
            </button>
          );
        })}
      </nav>

      {sampleRole ? (
        <button
          type="button"
          className="app-rail__demo-tools"
          aria-label="Demo tools"
          onClick={() => setDemoToolsOpen(true)}
        >
          <Wrench size={20} aria-hidden="true" />
          <span className="app-rail__label">Demo tools</span>
        </button>
      ) : null}

      <button type="button" className="app-rail__signout" aria-label="Sign out" onClick={signOut}>
        <SignOut size={20} aria-hidden="true" />
        <span className="app-rail__label">Sign out</span>
      </button>
    </aside>
  );
}
