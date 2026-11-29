import { Mockups } from '../mockups';
import { PageHeader } from '../ui';

/** Sample-only workflow mock screens, out of the primary navigation. */
export function DemoPage() {
  return (
    <section className="page" aria-label="Demo tools">
      <PageHeader
        title="Workflow mock screens"
        description="Static screens for discussion. These controls do not perform work."
        badges={[{ label: 'Mock', tone: 'warning' }]}
      />
      <Mockups />
    </section>
  );
}
