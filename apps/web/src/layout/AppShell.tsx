import { useEffect } from 'react';
import { Outlet, useLocation } from 'react-router-dom';
import { usePhoneLayout } from '../app/usePhoneLayout';
import { useWorkspace } from '../app/WorkspaceContext';
import { usesPortLinkLayout } from '../app/portlink';
import { DemoToolsDrawer } from './DemoToolsDrawer';
import { PhoneNav } from './PhoneNav';
import { Sidebar } from './Sidebar';
import { Topbar } from './Topbar';

/** Persistent shell around every authenticated page. */
export function AppShell() {
  const { user, error, appointmentNotice, dismissAppointmentNotice } = useWorkspace();
  const phone = usePhoneLayout();
  const { pathname } = useLocation();
  const portLink = usesPortLinkLayout(user?.role, pathname);

  useEffect(() => {
    if (portLink) document.documentElement.scrollTop = 0;
  }, [pathname, portLink]);

  return (
    <main
      className={`shell shell--with-rail${user?.role === 'driver' ? ' shell--driver' : ''}${portLink ? ' portlink-shell' : ''}`}
      data-role={user?.role}
    >
      <a className="skip-link" href="#case-content">
        Skip to case details
      </a>
      <Topbar portLink={portLink} phone={phone} />

      <div className="shell__body">
        {!phone && <Sidebar portLink={portLink} />}
        <div className="shell__content" id="case-content" tabIndex={-1}>
          {error ? (
            <p className="alert" role="alert">
              {error}
            </p>
          ) : null}
          {appointmentNotice ? (
            <p className="hint appointment-notice" data-testid="appointment-notice">
              {appointmentNotice}
              <button type="button" className="link-button" onClick={dismissAppointmentNotice}>
                Dismiss
              </button>
            </p>
          ) : null}
          <Outlet />
        </div>
      </div>

      <DemoToolsDrawer />
      {phone && <PhoneNav portLink={portLink} />}
    </main>
  );
}
