import { Link, useNavigate } from 'react-router-dom';
import { roleLabel, STAFF_ROLES, useWorkspace } from '../app/WorkspaceContext';
import { cropForRole } from '../config/photoStory';
import { ProfilePanel } from '../screens';
import { StatePanel } from '../ui';
import { VisualPageFrame } from '../visuals/VisualPageFrame';

/** Settings/profile is its own screen, not a header menu destination only. */
export function SettingsPage() {
  const { user, sampleRole, setDemoToolsOpen, signOut } = useWorkspace();
  const navigate = useNavigate();
  if (!user) return <StatePanel variant="loading" />;

  return (
    <section className="page" aria-label="Profile">
      <VisualPageFrame
        eyebrow="Account & theme"
        title="Profile"
        description="Account, theme and the limits of this prototype."
        art="parcel"
        photo={cropForRole(user.role)}
      >
        {STAFF_ROLES.includes(user.role) && (
          <section className="card workflow" aria-labelledby="agency-setup-heading">
            <h2 id="agency-setup-heading">Agency setup</h2>
            <p className="hint">
              Checklist rules are configured here. Guidance steps stay on the separate Guidance
              page.
            </p>
            <div className="page-header__actions">
              <Link className="link-button" to="/requirements">
                Manage requirements
              </Link>
              <Link className="link-button" to="/guidance">
                Review guidance
              </Link>
            </div>
          </section>
        )}
        <ProfilePanel
          email={user.email}
          roleLabel={roleLabel(user.role)}
          onSignOut={signOut}
          onStatusLimits={() => navigate('/status')}
          onOpenDemoTools={sampleRole ? () => setDemoToolsOpen(true) : undefined}
        />
      </VisualPageFrame>
    </section>
  );
}
