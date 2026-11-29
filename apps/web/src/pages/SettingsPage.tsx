import { useNavigate } from 'react-router-dom';
import { roleLabel, useWorkspace } from '../app/WorkspaceContext';
import { ProfilePanel } from '../screens';
import { PageHeader, StatePanel } from '../ui';

/** Settings/profile is its own screen, not a header menu destination only. */
export function SettingsPage() {
  const { user, signOut } = useWorkspace();
  const navigate = useNavigate();
  if (!user) return <StatePanel variant="loading" />;

  return (
    <section className="page" aria-label="Profile">
      <PageHeader title="Profile" description="Account, theme and the limits of this prototype." />
      <ProfilePanel
        email={user.email}
        roleLabel={roleLabel(user.role)}
        onSignOut={signOut}
        onStatusLimits={() => navigate('/status')}
      />
    </section>
  );
}
