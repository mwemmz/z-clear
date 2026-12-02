import { isSampleToken } from '../api';
import { RequirementsManager } from '../RequirementsManager';
import { STAFF_ROLES, useWorkspace } from '../app/WorkspaceContext';
import { cropForRole } from '../config/photoStory';
import { StatePanel } from '../ui';
import { VisualPageFrame } from '../visuals/VisualPageFrame';

/** Agency-owned requirement records. Nothing here is an official ZRA rule. */
export function RequirementsPage() {
  const { token, user } = useWorkspace();
  if (!token) return <StatePanel variant="loading" />;

  const canManage = STAFF_ROLES.includes(user?.role ?? '');

  return (
    <section className="page" aria-label="Requirements">
      <VisualPageFrame
        eyebrow="Checklist rules"
        title="Requirements"
        description="Agency-owned checklist rules. Confirm each with ZRA before treating it as official."
        art="docs"
        photo={cropForRole(user?.role)}
        badges={[{ label: 'Needs verification', tone: 'warning' }]}
      >
        {isSampleToken(token) ? (
          <StatePanel
            variant="empty"
            title="Live agency account needed"
            message="Requirements are managed through your agency's API account. The sample workspace does not send or store checklist rules."
          />
        ) : (
          <RequirementsManager token={token} canManage={canManage} />
        )}
      </VisualPageFrame>
    </section>
  );
}
