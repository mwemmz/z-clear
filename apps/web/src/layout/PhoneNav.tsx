import { useLocation, useNavigate } from 'react-router-dom';
import { isCurrentNav, phoneItemsFor } from '../app/navigation';
import { useWorkspace } from '../app/WorkspaceContext';

/** Short display labels keep six destinations readable on a 360px phone. */
const PHONE_LABELS: Record<string, string> = {
  Dashboard: 'Home',
  Settings: 'Profile',
  Notifications: 'Alerts',
  'Points & referrals': 'Rewards',
  'Find an agent': 'Agents',
  'My cases': 'Cases',
  Requirements: 'Rules',
  Guidance: 'Guide',
};

/** Phone navigation: the same destinations as the sidebar, no drawer or mock chrome. */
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
            {item.icon ?? <span aria-hidden="true" />}
            <span aria-hidden="true">{PHONE_LABELS[item.label] ?? item.label}</span>
          </button>
        );
      })}
    </nav>
  );
}
