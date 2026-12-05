import { afterEach, describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen, within } from '@testing-library/react';
import { BottomNav } from './BottomNav';
import { CaseSwitcher } from './CaseSwitcher';
import { ModePills } from './ModePills';
import { PrototypeBanner } from './PrototypeBanner';
import { RoleHome } from './RoleHome';
import { StatusAndLimits } from './StatusAndLimits';
import { THEME_STORAGE_KEY, THEME_CHANGE_EVENT } from './theme';
import { ThemeSwitcher } from './ui';

describe('UI rescue affordances', () => {
  afterEach(() => {
    sessionStorage.clear();
    window.localStorage.clear();
    document.documentElement.removeAttribute('data-theme');
    vi.unstubAllGlobals();
  });

  it('shows one dismissible prototype banner that stays dismissed for the session', () => {
    const first = render(<PrototypeBanner />);
    expect(screen.getByTestId('prototype-banner')).toHaveTextContent(
      /Customs happens in ASYCUDA World/,
    );
    fireEvent.click(screen.getByRole('button', { name: 'Dismiss prototype notice' }));
    expect(screen.queryByTestId('prototype-banner')).not.toBeInTheDocument();

    first.unmount();
    render(<PrototypeBanner />);
    expect(screen.queryByTestId('prototype-banner')).not.toBeInTheDocument();
  });

  it('labels every mode and explains each label on demand', () => {
    render(<ModePills isSample />);
    expect(screen.getByText('Simulated workspace')).toBeInTheDocument();
    for (const name of ['Real', 'Simulated', 'Mock', 'Roadmap']) {
      const pill = screen.getByTestId(`mode-pill-${name.toLowerCase()}`);
      expect(within(pill).getByText(name)).toBeInTheDocument();
      expect(pill.querySelector('summary')).toHaveAttribute(
        'aria-label',
        `About the ${name} label`,
      );
    }
    const mock = screen.getByTestId('mode-pill-mock');
    fireEvent.click(mock.querySelector('summary') as HTMLElement);
    expect(screen.getByText(/controls shown there do not perform work/)).toBeVisible();
  });

  it('moves case selection into one top-bar dropdown', () => {
    const onSelect = vi.fn();
    render(
      <CaseSwitcher
        cases={[
          { id: 's1', reference: 'ZC-1001', stageLabel: 'Duty paid' },
          { id: 's2', reference: 'ZC-1002', stageLabel: 'In transit' },
        ]}
        activeId="s1"
        onSelect={onSelect}
      />,
    );
    const select = screen.getByLabelText('Choose a case');
    expect(select).toHaveTextContent('ZC-1001 · Duty paid');
    fireEvent.change(select, { target: { value: 's2' } });
    expect(onSelect).toHaveBeenCalledWith('s2');
  });

  it('keeps one phone bar with a raised, labelled centre action', () => {
    const onNew = vi.fn();
    render(
      <BottomNav
        view="agents"
        secondaryLabel="Agents"
        newLabel="New case"
        onHome={vi.fn()}
        onCases={vi.fn()}
        onNew={onNew}
        onSecondary={vi.fn()}
        onProfile={vi.fn()}
      />,
    );
    const nav = screen.getByTestId('bottom-nav');
    expect(within(nav).getAllByRole('button')).toHaveLength(5);
    expect(within(nav).getByRole('button', { name: 'Agents' })).toHaveAttribute(
      'aria-current',
      'page',
    );
    const primary = within(nav).getByRole('button', { name: 'New case' });
    expect(primary).toHaveClass('zc-button--nav-new', 'bottom-nav__item--new');
    fireEvent.click(primary);
    expect(onNew).toHaveBeenCalledOnce();
  });

  it('hides empty home regions and keeps a single primary action', () => {
    render(
      <RoleHome
        eyebrow="Driver workspace"
        heading="Your delivery"
        description="One assigned case."
        tiles={[]}
        activity={[]}
        actions={[
          { label: 'Open case file', onClick: vi.fn(), primary: true },
          { label: 'Status and limits', onClick: vi.fn() },
        ]}
      >
        <p>One check-in card</p>
      </RoleHome>,
    );
    expect(screen.getByTestId('role-home')).toHaveTextContent('One check-in card');
    expect(screen.queryByTestId('home-tile')).not.toBeInTheDocument();
    expect(screen.queryByTestId('recent-activity')).not.toBeInTheDocument();
    expect(screen.getAllByTestId('quick-action')).toHaveLength(2);
    expect(screen.getByRole('button', { name: 'Open case file' })).toHaveClass(
      'zc-button--primary',
    );
  });

  it('explains labels and limits in one Profile page action', () => {
    const onOpenLoyalty = vi.fn();
    render(<StatusAndLimits onOpenLoyalty={onOpenLoyalty} onSignOut={vi.fn()} />);
    const page = screen.getByTestId('status-and-limits');
    for (const name of ['Real', 'Simulated', 'Mock', 'Roadmap']) {
      expect(within(page).getByText(name)).toBeInTheDocument();
    }
    expect(page).toHaveTextContent('never submits to ZRA');
    fireEvent.click(screen.getByTestId('loyalty-open'));
    expect(onOpenLoyalty).toHaveBeenCalledOnce();
  });

  it('offers Light, Warm and Dark and follows the OS until one is chosen', () => {
    const listener = vi.fn();
    window.localStorage.removeItem(THEME_STORAGE_KEY);
    window.addEventListener(THEME_CHANGE_EVENT, listener);
    render(<ThemeSwitcher />);
    expect(window.localStorage.getItem(THEME_STORAGE_KEY)).toBeNull();
    expect(screen.getAllByRole('button')).toHaveLength(3);
    fireEvent.click(screen.getByRole('button', { name: 'Dark' }));
    expect(window.localStorage.getItem(THEME_STORAGE_KEY)).toBe('dark');
    expect(document.documentElement.getAttribute('data-theme')).toBe('dark');
    expect(listener).toHaveBeenCalled();
    window.removeEventListener(THEME_CHANGE_EVENT, listener);
  });
});
