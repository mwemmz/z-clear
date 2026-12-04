import { CopilotTrigger } from '../demo/copilot/CopilotTrigger';
import { MockScreen } from './MockScreen';

/**
 * Cost check mock: only labelled sample figures; no duty, VAT or tax rate.
 * The Advance Tax line exists to demonstrate the co-pilot's scope limit. It is
 * explicitly a sample amount, never a ZRA assessment or a payable balance.
 */
export function MockCostCheck() {
  return (
    <MockScreen label="Cost check" note="What the app can show without a verified tariff rule.">
      <dl className="mock-kv">
        <dt>Agency service fee</dt>
        <dd className="sample-figures">K 450.00 (sample, not ZRA figures)</dd>
        <dt>Advance Tax (sample line)</dt>
        <dd className="sample-figures">
          K 7,200.00 (sample, not a ZRA figure)
          <CopilotTrigger promptId="advance-tax">Explain this tax</CopilotTrigger>
        </dd>
        <dt>Duty / VAT / tax rule</dt>
        <dd>No verified rule. Decided in ASYCUDA World.</dd>
        <dt>Payment effect</dt>
        <dd>Records an off-platform payment only. No money moves here.</dd>
      </dl>
      <p className="mock-hint">Never pay or file on a sample figure.</p>
    </MockScreen>
  );
}
