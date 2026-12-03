import { Gift } from '@phosphor-icons/react';
import { Button, StatusPill } from './ui';

interface Props {
  onOpen: () => void;
}

/** Compact home card that promotes the inert points and referral programme. */
export function ProgrammeCard({ onOpen }: Props) {
  return (
    <section
      className="card programme-card"
      data-testid="programme-card"
      aria-labelledby="programme-card-heading"
    >
      <div className="programme-card__icon" aria-hidden="true">
        <Gift size={24} />
      </div>
      <div className="programme-card__copy">
        <span className="eyebrow">Points &amp; referrals</span>
        <h2 id="programme-card-heading">Referral records</h2>
        <p className="hint">
          Structure only. No earning rate, reward or referral claim is configured.
        </p>
      </div>
      <div className="programme-card__aside">
        <StatusPill tone="warning">Needs verification</StatusPill>
        <Button variant="secondary" onClick={onOpen}>
          Open programme
        </Button>
      </div>
    </section>
  );
}
