import { CaretDown, UserCircle } from '@phosphor-icons/react';
import { useNavigate } from 'react-router-dom';
import { roleLabel, useWorkspace } from '../app/WorkspaceContext';
import { isAgencyWorkspace } from '../app/portlink';
import { ThemeSwitcher } from '../ui';

/** Account menu: identity, theme, status, demo tools and sign out. Nothing else. */
export function UserMenu({ rail = false }: { rail?: boolean }) {
  const { user, sampleRole, signOut, setDemoToolsOpen } = useWorkspace();
  const navigate = useNavigate();
  if (!user) return null;

  return (
    <details className={`header-menu user-menu${rail ? ' portlink-account' : ''}`}>
      <summary aria-label={`Open account menu for ${user.email}`}>
        {rail ? (
          <>
            <span className="portlink-account__initials" aria-hidden="true">
              {user.email.slice(0, 2).toUpperCase()}
            </span>
            <span className="portlink-account__identity">
              <strong>{user.email.split('@')[0]}</strong>
              <small>{roleLabel(user.role)}</small>
            </span>
          </>
        ) : (
          <>
            <UserCircle size={20} aria-hidden="true" />
            <span>{user.email}</span>
          </>
        )}
        <CaretDown size={16} aria-hidden="true" />
      </summary>
      <div className="header-menu__panel">
        <p className="user-menu__role" data-testid="role-badge">
          {roleLabel(user.role)}
        </p>
        <button type="button" onClick={() => navigate('/settings')}>
          Account
        </button>
        <ThemeSwitcher compact />
        <button type="button" onClick={() => navigate('/status')}>
          Status and limits
        </button>
        {isAgencyWorkspace(user.role) ? (
          <button type="button" onClick={() => navigate('/guidance')}>
            Guidance
          </button>
        ) : null}
        {sampleRole ? (
          <button type="button" onClick={() => setDemoToolsOpen(true)}>
            Demo tools
          </button>
        ) : null}
        <button type="button" onClick={signOut}>
          Sign out
        </button>
      </div>
    </details>
  );
}
