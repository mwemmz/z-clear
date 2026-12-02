import { useWorkspace } from '../app/WorkspaceContext';
import { cropForRole } from '../config/photoStory';
import { AgentDirectory } from '../AgentDirectory';
import { Button, StatePanel } from '../ui';
import { VisualPageFrame } from '../visuals/VisualPageFrame';

/**
 * Importer-only appointment surface. `agent_directory:read` is granted to
 * `client_viewer` alone (see docs/permissions-matrix.md), so no other role may
 * request the directory; AppRoutes keeps them out of this route entirely.
 */
export function AgentsPage() {
  const { token, user, current, handleAppointed } = useWorkspace();

  if (!token || !user) return <StatePanel variant="loading" />;

  return (
    <section className="page" aria-label="Find an agent">
      <VisualPageFrame
        eyebrow="Agency directory"
        title="Find an agent"
        description="Licence status is simulated until a verified source is connected."
        art="fleet"
        photo={cropForRole('client_viewer')}
        badges={[{ label: 'Simulated' }]}
      >
        {current && !current.assignedAgentId ? (
          <AgentDirectory token={token} caseId={current.id} onAppointed={handleAppointed} />
        ) : (
          <StatePanel
            variant="empty"
            title="No agent appointment is needed"
            message="An agent is already assigned, or there is no case to transfer."
            action={
              <Button variant="secondary" onClick={() => window.history.back()}>
                Go back
              </Button>
            }
          />
        )}
      </VisualPageFrame>
    </section>
  );
}
