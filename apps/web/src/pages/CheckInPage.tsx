import { useWorkspace } from '../app/WorkspaceContext';
import { cropForRole } from '../config/photoStory';
import { DriverCheckIn } from '../DriverCheckIn';
import { Button, StatePanel } from '../ui';
import { VisualPageFrame } from '../visuals/VisualPageFrame';
import { CorridorMapCard } from '../visuals/LogisticsVisuals';
import { useNavigate } from 'react-router-dom';

/** A driver gets one page and one manual check-in, nothing else. */
export function CheckInPage() {
  const { token, detail, handleCheckedIn } = useWorkspace();
  const navigate = useNavigate();

  return (
    <section className="page" aria-label="Driver check-in">
      <VisualPageFrame
        eyebrow="Driver arrival"
        title="Check-in"
        description="Record arrival against the assigned case. The stage stays unchanged."
        art="truck"
        photo={cropForRole('driver')}
      >
        {detail ? (
          <div style={{ marginBottom: 'var(--space-4)' }}>
            <CorridorMapCard
              origin={detail.origin ?? 'Border'}
              destination={detail.destination ?? 'Lusaka ICD'}
              stage={detail.stage}
              darkSheet
            />
          </div>
        ) : null}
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
      </VisualPageFrame>
    </section>
  );
}
