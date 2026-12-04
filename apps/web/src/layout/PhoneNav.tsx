import { useLocation, useNavigate } from 'react-router-dom';
import { isCurrentNav, phoneItemsFor, phoneLabelFor } from '../app/navigation';
import { useWorkspace } from '../app/WorkspaceContext';

/** Compact mobile navigation: the same role-specific destinations as the sidebar. */
export function PhoneNav() {
  const { user } = useWorkspace();
  const navigate = useNavigate();
  const location = useLocation();
  const items = phoneItemsFor(user?.role);

  return (
    <nav className="bottom-nav" data-testid="bottom-nav" aria-label="Phone navigation">
      {items.map((item) => {
        const current = isCurrentNav(location.pathname, item);
        return (
          <button
            key={item.label}
            type="button"
            className="bottom-nav__item"
            aria-label={item.label}
            aria-current={current ? 'page' : undefined}
            onClick={() => navigate(item.path)}
          >
            <span className="bottom-nav__icon" aria-hidden="true">
              {item.icon ?? <span className="bottom-nav__dot" />}
            </span>
            <span className="bottom-nav__label">{phoneLabelFor(item.label)}</span>
          </button>
        );
      })}
    </nav>
  );
}
