import { useLocation, useNavigate } from 'react-router-dom';
import { isCurrentNav, phoneItemsFor, portLinkNavItems } from '../app/navigation';
import { useWorkspace } from '../app/WorkspaceContext';

/** Phone navigation: the same destinations as the sidebar, no drawer or mock chrome. */
export function PhoneNav({ portLink = false }: { portLink?: boolean }) {
  const { user, current } = useWorkspace();
  const navigate = useNavigate();
  const location = useLocation();
  const items = phoneItemsFor(user?.role).map((item) => ({
    ...item,
    label: item.label === 'Dashboard' ? 'Home' : item.label === 'Settings' ? 'Profile' : item.label,
  }));

  if (portLink) {
    const links = portLinkNavItems(location.pathname, current?.id, true);
    return (
      <nav
        className="bottom-nav portlink-phone-nav"
        data-testid="bottom-nav"
        aria-label="Phone navigation"
      >
        {links.map(({ label, path, active, Icon }) => (
          <button
            type="button"
            className="bottom-nav__item"
            key={label}
            aria-current={active ? 'page' : undefined}
            onClick={() => navigate(path)}
          >
            <Icon size={20} stroke={1.65} aria-hidden="true" />
            {label}
          </button>
        ))}
      </nav>
    );
  }

  return (
    <nav className="bottom-nav" data-testid="bottom-nav" aria-label="Phone navigation">
      {items.map((item) => {
        const current = isCurrentNav(location.pathname, item);
        return (
          <button
            key={item.label}
            type="button"
            className="bottom-nav__item"
            aria-current={current ? 'page' : undefined}
            onClick={() => navigate(item.path)}
          >
            {item.icon ?? <span aria-hidden="true" className="bottom-nav__dot" />}
            <span>{item.label}</span>
          </button>
        );
      })}
    </nav>
  );
}
