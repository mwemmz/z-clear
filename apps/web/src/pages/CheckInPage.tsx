import { useWorkspace } from '../app/WorkspaceContext';
import { DriverCheckIn } from '../DriverCheckIn';
import { Button, PageHeader, StatePanel } from '../ui';
import { useNavigate } from 'react-router-dom';

/** A driver gets one page and one manual check-in, nothing else. */
export function CheckInPage() {
  const { token, detail, handleCheckedIn } = useWorkspace();
  const navigate = useNavigate();

  return (
    <section className="page" aria-label="Driver check-in">
      <PageHeader
        title="Check-in"
        description="Record arrival against the assigned case. The stage stays unchanged."
      />
      <div className="checkin-card" data-testid="checkin-card">
        {token && detail ? (
          <DriverCheckIn token={token} shipment={detail} onCheckedIn={handleCheckedIn} />
        ) : (
          <StatePanel
            variant="empty"
            title="No assigned delivery"
            message="Ask your agency to assign a shipment to this driver account."
            action={
              <Button variant="secondary" onClick={() => navigate('/')}>
                Refresh view
              </Button>
            }
          />
        )}
      </div>
    </section>
  );
}
