import { act, fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { BackgroundPlate } from './BackgroundPlate';
import { PHOTO_STORAGE_KEY } from './photo';
import { setPlateState } from './plates';

vi.mock('../app/usePhoneLayout', () => ({ usePhoneLayout: () => false }));
const workspaceState = vi.hoisted(() => ({ user: null as { role: string } | null }));
vi.mock('../app/WorkspaceContext', () => ({
  useWorkspace: () => workspaceState,
}));

const storage = new Map<string, string>();
const localStorageMock: Storage = {
  get length() {
    return storage.size;
  },
  clear: () => storage.clear(),
  getItem: (key) => storage.get(key) ?? null,
  key: (index) => [...storage.keys()][index] ?? null,
  removeItem: (key) => storage.delete(key),
  setItem: (key, value) => storage.set(key, String(value)),
};

function renderPlate(pathname = '/sign-in', user: { role: string } | null = null) {
  workspaceState.user = user;
  return render(
    <MemoryRouter initialEntries={[pathname]}>
      <BackgroundPlate />
    </MemoryRouter>,
  );
}

describe('BackgroundPlate', () => {
  beforeEach(() => {
    Object.defineProperty(window, 'localStorage', { configurable: true, value: localStorageMock });
    window.localStorage.clear();
    document.documentElement.removeAttribute('data-photo');
    document.documentElement.removeAttribute('data-plate-intensity');
    document.documentElement.removeAttribute('data-plate-blur');
    workspaceState.user = { role: 'client_viewer' };
    act(() => setPlateState('none'));
  });

  it('renders the decorative hero plate on sign-in', () => {
    window.localStorage.setItem('zclear-theme', 'light');
    window.localStorage.setItem(PHOTO_STORAGE_KEY, 'full');
    renderPlate('/sign-in');
    const layer = screen.getByTestId('background-plate');
    expect(layer).toHaveAttribute('aria-hidden', 'true');
    expect(layer).toHaveAttribute('data-intensity', 'hero');
    expect(layer).toHaveAttribute('data-band', 'hero');
    expect(layer.querySelector('picture')).not.toBeNull();
    expect(layer.querySelector('img')).toHaveAttribute('alt', '');
  });

  it('does not render a background plate in the authenticated workspace', () => {
    window.localStorage.setItem('zclear-theme', 'light');
    window.localStorage.setItem(PHOTO_STORAGE_KEY, 'full');
    renderPlate('/', { role: 'client_viewer' });
    expect(screen.queryByTestId('background-plate')).toBeNull();
    expect(document.documentElement).toHaveAttribute('data-plate-intensity', 'off');
  });

  it('removes the picture and placeholder when Photo is Off', () => {
    window.localStorage.setItem('zclear-theme', 'light');
    window.localStorage.setItem(PHOTO_STORAGE_KEY, 'off');
    renderPlate('/sign-in');
    const layer = screen.getByTestId('background-plate');
    expect(layer).toHaveAttribute('data-intensity', 'off');
    expect(layer.querySelector('picture')).toBeNull();
    expect(layer.querySelector('.plate-layer__placeholder')).not.toHaveAttribute('style');
    expect(layer.querySelector('.plate-layer__scrim')).not.toBeNull();
  });

  it('falls back to the token gradient when the sign-in image fails to load', () => {
    window.localStorage.setItem('zclear-theme', 'light');
    window.localStorage.setItem(PHOTO_STORAGE_KEY, 'full');
    renderPlate('/sign-in');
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
    renderPlate('/sign-in');
    act(() => setPlateState('success'));
    const layer = screen.getByTestId('background-plate');
    expect(layer).toHaveAttribute('data-intensity', 'hero');
    expect(layer.querySelector('img')?.getAttribute('src')).toContain('7-success');
  });
});
