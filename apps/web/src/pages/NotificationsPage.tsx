import { useWorkspace } from '../app/WorkspaceContext';
import { NotificationStatus } from '../NotificationStatus';
import { PageHeader, StatePanel } from '../ui';

/** Delivery outcomes are recorded by the outbox, not sent by this app. */
export function NotificationsPage() {
  const { token, user } = useWorkspace();
  if (!token || !user) return <StatePanel variant="loading" />;

  return (
    <section className="page" aria-label="Notifications">
      <PageHeader
        title="Notifications"
        description="Outbox outcomes only. No message is transmitted by this workspace."
        badges={[{ label: 'Simulated' }]}
      />
      <NotificationStatus key={`notifications-page-${user.id}`} token={token} />
    </section>
  );
}
