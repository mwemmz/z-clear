import { useLocation, useNavigate } from 'react-router-dom';
import { isCurrentNav, phoneItemsFor } from '../app/navigation';
import { useWorkspace } from '../app/WorkspaceContext';

/** Phone navigation: the same destinations as the sidebar, no drawer or mock chrome. */
export function PhoneNav() {
  const { user } = useWorkspace();
  const navigate = useNavigate();
  const location = useLocation();
  const items = phoneItemsFor(user?.role).map((item) => ({
    ...item,
    label: item.label === 'Dashboard' ? 'Home' : item.label === 'Settings' ? 'Profile' : item.label,
  }));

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
