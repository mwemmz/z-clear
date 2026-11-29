import { useWorkspace } from '../app/WorkspaceContext';
import { RegistryGuidance } from '../RegistryGuidance';
import { PageHeader, StatePanel } from '../ui';

/** Agency-owned requirement records. Nothing here is an official ZRA rule. */
export function RequirementsPage() {
  const { token } = useWorkspace();
  if (!token) return <StatePanel variant="loading" />;
  return (
    <section className="page" aria-label="Requirements">
      <PageHeader
        title="Requirements"
        description="Agency-owned steps marked unverified until a source is checked."
        badges={[{ label: 'Needs verification', tone: 'warning' }]}
      />
      <RegistryGuidance token={token} />
    </section>
  );
}
