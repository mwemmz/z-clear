import { Outlet } from 'react-router-dom';
import { usePhoneLayout } from '../app/usePhoneLayout';
import { useWorkspace } from '../app/WorkspaceContext';
import { CaseCopilotDrawer } from '../demo/copilot/CaseCopilotDrawer';
import { DemoGuide } from '../demo/DemoGuide';
import { DemoToolsDrawer } from './DemoToolsDrawer';
import { PhoneNav } from './PhoneNav';
import { Sidebar } from './Sidebar';
import { Topbar } from './Topbar';

/** Persistent shell around every authenticated page. */
export function AppShell() {
  const { user, error, appointmentNotice, dismissAppointmentNotice, demoGuideOpen } =
    useWorkspace();
  const phone = usePhoneLayout();

  return (
    <main
      className={`shell shell--with-rail${user?.role === 'driver' ? ' shell--driver' : ''}`}
      data-role={user?.role}
    >
      <a className="skip-link" href="#case-content">
        Skip to case details
      </a>
      <Topbar />

      <div className="shell__body">
        {!phone && <Sidebar />}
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
      <CaseCopilotDrawer />
      {demoGuideOpen ? <DemoGuide /> : null}
      {phone && <PhoneNav />}
    </main>
  );
}
