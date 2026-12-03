import { useWorkspace } from '../app/WorkspaceContext';
import { cropForRole } from '../config/photoStory';
import { LoyaltyContent } from '../LoyaltyContent';
import { StatePanel } from '../ui';
import { VisualPageFrame } from '../visuals/VisualPageFrame';

/**
 * First-class programme page. It shows the same inert structure as the side
 * panel; no points, rewards or referral incentives exist without owner rules.
 */
export function RewardsPage() {
  const { token, user, sampleRole } = useWorkspace();
  if (!token || !user) return <StatePanel variant="loading" />;

  return (
    <section className="page" aria-label="Points and referrals">
      <VisualPageFrame
        eyebrow="Programme"
        title="Points & referrals"
        description="Structural records only. Nothing is earned, offered or claimed until verified rules exist."
        art="docs"
        photo={cropForRole(user.role)}
        badges={[{ label: 'Needs verification', tone: 'warning' }]}
      >
        <LoyaltyContent token={token} role={user.role} isSample={Boolean(sampleRole)} />
      </VisualPageFrame>
    </section>
  );
}
