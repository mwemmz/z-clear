import { act, fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { BackgroundPlate } from './BackgroundPlate';
import { PHOTO_STORAGE_KEY } from './photo';
import { setPlateState } from './plates';

vi.mock('../app/usePhoneLayout', () => ({ usePhoneLayout: () => false }));
vi.mock('../app/WorkspaceContext', () => ({
  useWorkspace: () => ({ user: { role: 'client_viewer' } }),
}));

function renderPlate() {
  return render(
    <MemoryRouter initialEntries={['/']}>
      <BackgroundPlate />
    </MemoryRouter>,
  );
}

describe('BackgroundPlate', () => {
  beforeEach(() => {
    window.localStorage.clear();
    document.documentElement.removeAttribute('data-photo');
    document.documentElement.removeAttribute('data-plate-intensity');
    document.documentElement.removeAttribute('data-plate-blur');
    act(() => setPlateState('none'));
  });

  it('renders a decorative hero plate for the importer home', () => {
    window.localStorage.setItem('zclear-theme', 'light');
    window.localStorage.setItem(PHOTO_STORAGE_KEY, 'full');
    renderPlate();
    const layer = screen.getByTestId('background-plate');
    expect(layer).toHaveAttribute('aria-hidden', 'true');
    expect(layer).toHaveAttribute('data-intensity', 'hero');
    expect(layer).toHaveAttribute('data-band', 'hero');
    expect(layer.querySelector('picture')).not.toBeNull();
    expect(layer.querySelector('img')).toHaveAttribute('alt', '');
  });

  it('removes the picture when Photo is Off', () => {
    window.localStorage.setItem('zclear-theme', 'light');
    window.localStorage.setItem(PHOTO_STORAGE_KEY, 'off');
    renderPlate();
    const layer = screen.getByTestId('background-plate');
    expect(layer).toHaveAttribute('data-intensity', 'off');
    expect(layer.querySelector('picture')).toBeNull();
    expect(layer.querySelector('.plate-layer__scrim')).not.toBeNull();
  });

  it('falls back to the token gradient when the image fails to load', () => {
    window.localStorage.setItem('zclear-theme', 'light');
    window.localStorage.setItem(PHOTO_STORAGE_KEY, 'full');
    renderPlate();
    const layer = screen.getByTestId('background-plate');
    const image = layer.querySelector('img');
    expect(image).not.toBeNull();
    fireEvent.error(image!);
    expect(layer.querySelector('picture')).toBeNull();
    expect(layer.querySelector('.plate-layer__placeholder')).not.toBeNull();
  });

  it('honours a brief success override until the route changes', () => {
    window.localStorage.setItem('zclear-theme', 'light');
    window.localStorage.setItem(PHOTO_STORAGE_KEY, 'full');
    renderPlate();
    act(() => setPlateState('success'));
    const layer = screen.getByTestId('background-plate');
    expect(layer).toHaveAttribute('data-intensity', 'hero');
    expect(layer.querySelector('img')?.getAttribute('src')).toContain('7-success');
  });
});
