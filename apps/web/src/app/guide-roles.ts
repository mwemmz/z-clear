import type { SampleRole } from '../api';

export const GUIDE_ROLES: ReadonlyArray<{ role: SampleRole; description: string }> = [
  {
    role: 'agent_staff',
    description: 'Reviews the case, asks questions and records invoices and payments.',
  },
  {
    role: 'client_viewer',
    description: 'Sees only their own case, checklist and approval questions.',
  },
  {
    role: 'platform_admin',
    description: 'Sets up the demo workspace and checks all tenant workflows.',
  },
  {
    role: 'driver',
    description: 'Sees an assigned shipment and records one manual check-in.',
  },
];
