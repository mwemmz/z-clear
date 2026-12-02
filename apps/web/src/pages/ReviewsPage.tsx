import { STAFF_ROLES, useWorkspace } from '../app/WorkspaceContext';
import { cropForRole } from '../config/photoStory';
import { AgentReviews } from '../AgentReviews';
import { Button, StatePanel } from '../ui';
import { VisualPageFrame } from '../visuals/VisualPageFrame';
import { useNavigate } from 'react-router-dom';

/** The agency-wide review inbox, separate from the per-case Review tab. */
export function ReviewsPage() {
  const { token, user, shipments, refreshCase } = useWorkspace();
  const navigate = useNavigate();

  if (token && user && !STAFF_ROLES.includes(user.role)) {
    return (
      <StatePanel
        variant="denied"
        title="Reviews are not available for this role"
        message="Your case review questions stay inside your own case file."
        action={
          <Button variant="primary" onClick={() => navigate('/cases')}>
            Open my cases
          </Button>
        }
      />
    );
  }

  return (
    <section className="page" aria-label="Review inbox">
      <VisualPageFrame
        eyebrow="Agency inbox"
        title="Reviews"
        description="Draft reviews sent by importers and the agency's manual response."
        art="docs"
        photo={cropForRole(user?.role)}
        badges={[{ label: 'Simulated' }]}
      >
        {token ? (
          <AgentReviews token={token} shipments={shipments} onChanged={() => refreshCase(false)} />
        ) : (
          <StatePanel variant="loading" />
        )}
      </VisualPageFrame>
    </section>
  );
}
