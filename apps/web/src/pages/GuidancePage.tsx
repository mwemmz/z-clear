import { useWorkspace } from '../app/WorkspaceContext';
import { cropForRole } from '../config/photoStory';
import { RegistryGuidance } from '../RegistryGuidance';
import { StatePanel } from '../ui';
import { VisualPageFrame } from '../visuals/VisualPageFrame';

/** Registry guidance is configuration data, not a feed from ZRA. */
export function GuidancePage() {
  const { token, user } = useWorkspace();
  if (!token) return <StatePanel variant="loading" />;
  return (
    <section className="page" aria-label="Guidance">
      <VisualPageFrame
        eyebrow="Agency steps"
        title="Guidance"
        description="Steps your agency has recorded for this workspace. Confirm each with ZRA."
        art="docs"
        photo={cropForRole(user?.role)}
        badges={[{ label: 'Needs verification', tone: 'warning' }]}
      >
        <RegistryGuidance token={token} />
      </VisualPageFrame>
    </section>
  );
}
