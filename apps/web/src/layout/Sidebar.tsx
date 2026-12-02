import { useLocation, useNavigate } from 'react-router-dom';
import { isCurrentNav, navItemsFor, portLinkNavItems } from '../app/navigation';
import { useWorkspace } from '../app/WorkspaceContext';
import { UserMenu } from './UserMenu';

/** Flat, quiet primary navigation. No borders between items, one active fill. */
export function Sidebar({ portLink = false }: { portLink?: boolean }) {
  const { user, signOut, current } = useWorkspace();
  const navigate = useNavigate();
  const location = useLocation();
  const items = navItemsFor(user?.role);

  if (portLink) {
    const links = portLinkNavItems(location.pathname, current?.id);
    return (
      <aside
        className="app-rail portlink-rail"
        data-testid="app-rail"
        aria-label="Primary navigation"
      >
        <div className="portlink-rail__brand">
          <strong>PortLink</strong>
          <span>Clearing workspace</span>
        </div>
        <nav className="app-rail__nav" aria-label="Workspace sections">
          {links.map(({ label, path, active, Icon }) => (
            <button
              key={label}
              type="button"
              aria-current={active ? 'page' : undefined}
              onClick={() => navigate(path)}
            >
              <Icon size={20} stroke={1.65} aria-hidden="true" />
              <span className="app-rail__label">{label}</span>
            </button>
          ))}
        </nav>
        <UserMenu rail />
      </aside>
    );
  }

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
