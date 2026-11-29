import { useWorkspace } from '../app/WorkspaceContext';
import { RegistryGuidance } from '../RegistryGuidance';
import { PageHeader, StatePanel } from '../ui';

/** Registry guidance is configuration data, not a feed from ZRA. */
export function GuidancePage() {
  const { token } = useWorkspace();
  if (!token) return <StatePanel variant="loading" />;
  return (
    <section className="page" aria-label="Guidance">
      <PageHeader
        title="Guidance"
        description="Steps your agency has recorded for this workspace. Confirm each with ZRA."
        badges={[{ label: 'Needs verification', tone: 'warning' }]}
      />
      <RegistryGuidance token={token} />
    </section>
  );
}
