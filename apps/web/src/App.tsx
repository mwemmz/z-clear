import { HashRouter } from 'react-router-dom';
import { AppRoutes } from './app/AppRoutes';
import { WorkspaceProvider } from './app/WorkspaceContext';

/**
 * Hash routing keeps every screen addressable on static hosting without
 * server rewrites. WorkspaceProvider owns session, API reads and mutations;
 * route components only render the work for their screen.
 */
export function App() {
  return (
    <HashRouter>
      <WorkspaceProvider>
        <AppRoutes />
      </WorkspaceProvider>
    </HashRouter>
  );
}
