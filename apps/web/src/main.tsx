import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { App } from './App';
import './index.css';
import './styles/fonts.css';
import './styles/photo-compositions.css';
import './styles/accessibility.css';

const container = document.getElementById('root');
if (!container) {
  throw new Error('Root container #root not found');
}

const root = createRoot(container);
const params = new URLSearchParams(window.location.search);
const devPath = import.meta.env.DEV ? window.location.pathname.replace(/\/$/, '') : '';
const isDesignRoute = devPath === '/design';
const isPlateEditorRoute = devPath === '/design/plate-editor';

if (isPlateEditorRoute) {
  void import('./dev/PlateEditor').then(({ PlateEditor }) => {
    root.render(
      <StrictMode>
        <PlateEditor />
      </StrictMode>,
    );
  });
} else if (isDesignRoute) {
  // The gallery is dev-only and stays out of the production bundle.
  void import('./design/DesignGallery').then(({ DesignGallery }) => {
    root.render(
      <StrictMode>
        <DesignGallery screen={params.get('screen')} state={params.get('state')} />
      </StrictMode>,
    );
  });
} else {
  root.render(
    <StrictMode>
      <App />
    </StrictMode>,
  );
}
