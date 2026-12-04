import { MockScreen } from './MockScreen';

export function MockAirtime() {
  return (
    <MockScreen label="Airtime incentive" note="On-time stage completion sample.">
      <p>
        <strong>Agent earns K2 airtime (mock).</strong>
      </p>
      <p className="mock-hint">Demo-only. No airtime is purchased or persisted.</p>
    </MockScreen>
  );
}
