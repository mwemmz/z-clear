import { useNavigate } from 'react-router-dom';
import { Button, StatePanel } from '../ui';

/** Unknown deep links land in a real state, not a blank shell. */
export function NotFoundPage() {
  const navigate = useNavigate();
  return (
    <StatePanel
      variant="empty"
      title="This page does not exist"
      message="Open your workspace to find the work available to your role."
      action={
        <Button variant="primary" onClick={() => navigate('/')}>
          Go to workspace
        </Button>
      }
    />
  );
}
