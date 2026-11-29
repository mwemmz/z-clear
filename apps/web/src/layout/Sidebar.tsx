import { useLocation, useNavigate } from 'react-router-dom';
import { isCurrentNav, navItemsFor } from '../app/navigation';
import { useWorkspace } from '../app/WorkspaceContext';

/** Flat, quiet primary navigation. No borders between items, one active fill. */
export function Sidebar() {
  const { user, signOut } = useWorkspace();
  const navigate = useNavigate();
  const location = useLocation();
  const items = navItemsFor(user?.role);

  return (
    <aside className="app-rail" data-testid="app-rail" aria-label="Primary navigation">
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
      <button type="button" className="app-rail__signout" aria-label="Sign out" onClick={signOut}>
        <span>Sign out</span>
      </button>
    </aside>
  );
}
