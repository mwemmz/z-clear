import { Button } from './ui';

interface Props {
  onOpenLoyalty: () => void;
  onSignOut: () => void;
}

const LABELS = [
  {
    name: 'Real',
    detail: 'Saved through the API by your team. A manual agency record, not a ZRA status feed.',
  },
  {
    name: 'Simulated',
    detail: 'The synthetic sample workspace. No network calls and no customer data.',
  },
  {
    name: 'Mock',
    detail: 'Layout previews. Their controls are shown for layout only and do no work.',
  },
  {
    name: 'Roadmap',
    detail: 'Planned work that is not available in this prototype.',
  },
];

const LIMITS = [
  'Customs assessment and release happen in ASYCUDA World. This app never submits to ZRA.',
  'Stage updates are recorded by your agency. There is no live ZRA status feed.',
  'No duty, VAT or fee amount is calculated or verified here. Any figure shown is an agency record.',
  'Loyalty and referrals are read-only structure with no configured rules.',
  'The SMS channel is a mock that records a skipped outcome and sends nothing.',
  'Case links are shareable inside this workspace; they carry only an opaque case ID and tab.',
];

/** The single place that explains every label and every hard boundary. */
export function StatusAndLimits({ onOpenLoyalty, onSignOut }: Props) {
  return (
    <section
      className="card status-limits"
      data-testid="status-and-limits"
      aria-labelledby="status-heading"
    >
      <header className="status-limits__head">
        <span className="eyebrow">Profile</span>
        <h2 id="status-heading">Status and limits</h2>
        <p>What each label means, and what this prototype deliberately does not do.</p>
      </header>

      <h3>Data labels</h3>
      <dl className="status-limits__list">
        {LABELS.map((label) => (
          <div key={label.name} data-label={label.name.toLowerCase()}>
            <dt>{label.name}</dt>
            <dd>{label.detail}</dd>
          </div>
        ))}
      </dl>

      <h3>Current limits</h3>
      <ol className="status-limits__limits">
        {LIMITS.map((limit) => (
          <li key={limit}>{limit}</li>
        ))}
      </ol>

      <div className="status-limits__actions">
        <Button variant="secondary" data-testid="loyalty-open" onClick={onOpenLoyalty}>
          Points & referrals
        </Button>
        <Button variant="ghost" onClick={onSignOut}>
          Sign out
        </Button>
      </div>
    </section>
  );
}
