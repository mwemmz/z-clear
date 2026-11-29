import { Bell } from '@phosphor-icons/react';
import { useNavigate } from 'react-router-dom';
import { useNotifications } from '../app/useNotifications';
import { useWorkspace } from '../app/WorkspaceContext';

/** Bell reads the same append-only outbox as the Notifications page. */
export function NotificationsBell() {
  const { token } = useWorkspace();
  const navigate = useNavigate();
  const { items, busy } = useNotifications(token);

  return (
    <details className="notification-bell">
      <summary
        aria-label={`Notifications, ${items.length} delivery outcome${items.length === 1 ? '' : 's'}`}
      >
        <Bell size={20} aria-hidden="true" />
        {items.length > 0 ? <span className="notification-bell__count">{items.length}</span> : null}
      </summary>
      <div className="notification-bell__panel">
        <strong>Notifications</strong>
        {busy ? (
          <p>Loading delivery outcomes…</p>
        ) : items.length === 0 ? (
          <p>No delivery outcomes recorded.</p>
        ) : (
          <ul>
            {items.slice(0, 3).map((item) => (
              <li key={item.id}>
                <p>{item.subject}</p>
                <span>{item.channel === 'sms_mock' ? 'SMS mock · nothing sent' : item.status}</span>
              </li>
            ))}
          </ul>
        )}
        <button type="button" className="link-button" onClick={() => navigate('/notifications')}>
          View all
        </button>
      </div>
    </details>
  );
}
