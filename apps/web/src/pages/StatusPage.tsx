import { useState } from 'react';
import { useWorkspace } from '../app/WorkspaceContext';
import { LoyaltyPanel } from '../LoyaltyPanel';
import { StatusAndLimits } from '../StatusAndLimits';
import { PageHeader, StatePanel } from '../ui';

/** Honest status page: what is real, simulated, mock, and out of scope. */
export function StatusPage() {
  const { token, user, sampleRole, signOut } = useWorkspace();
  const [loyaltyOpen, setLoyaltyOpen] = useState(false);
  if (!token || !user) return <StatePanel variant="loading" />;

  return (
    <section className="page" aria-label="Status and limits">
      <PageHeader
        title="Status and limits"
        description="The boundary between this workspace and customs systems."
      />
      <StatusAndLimits onOpenLoyalty={() => setLoyaltyOpen(true)} onSignOut={signOut} />
      {loyaltyOpen ? (
        <LoyaltyPanel
          open={loyaltyOpen}
          onClose={() => setLoyaltyOpen(false)}
          token={token}
          role={user.role}
          isSample={Boolean(sampleRole)}
        />
      ) : null}
    </section>
  );
}
