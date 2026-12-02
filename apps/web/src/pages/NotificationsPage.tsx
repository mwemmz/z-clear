import { useWorkspace } from '../app/WorkspaceContext';
import { cropForRole } from '../config/photoStory';
import { NotificationStatus } from '../NotificationStatus';
import { StatePanel } from '../ui';
import { VisualPageFrame } from '../visuals/VisualPageFrame';

/** Delivery outcomes are recorded by the outbox, not sent by this app. */
export function NotificationsPage() {
  const { token, user } = useWorkspace();
  if (!token || !user) return <StatePanel variant="loading" />;

  return (
    <section className="page" aria-label="Notifications">
      <VisualPageFrame
        eyebrow="Outbox ledger"
        title="Notifications"
        description="Outbox outcomes only. No message is transmitted by this workspace."
        art="parcel"
        photo={cropForRole(user.role)}
        badges={[{ label: 'Simulated' }]}
      >
        <NotificationStatus key={`notifications-page-${user.id}`} token={token} />
      </VisualPageFrame>
    </section>
  );
}
