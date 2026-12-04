import { CaretDown, Check, Gear, SignOut, Wrench, X } from '@phosphor-icons/react';
import {
  useEffect,
  useRef,
  useState,
  type KeyboardEvent as ReactKeyboardEvent,
  type RefObject,
} from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { SAMPLE_ROLE_LABELS, SAMPLE_ROLES, type SampleRole, type UserProfile } from '../api';
import { isCurrentNav, phoneItemsFor, phoneLabelFor } from '../app/navigation';
import { roleLabel } from '../app/WorkspaceContext';
import { displayNameFromEmail } from './profile';

type MobileMenuDrawerProps = {
  open: boolean;
  menuButtonRef: RefObject<HTMLButtonElement | null>;
  onClose: () => void;
  user: UserProfile | null;
  sampleRole: SampleRole | null;
  loginSample: (role: SampleRole, reset?: boolean) => Promise<boolean>;
  signOut: () => void;
};

export function MobileMenuDrawer({
  open,
  menuButtonRef,
  onClose,
  user,
  sampleRole,
  loginSample,
  signOut,
}: MobileMenuDrawerProps) {
  const navigate = useNavigate();
  const location = useLocation();
  const drawerRef = useRef<HTMLElement>(null);
  const closeRef = useRef<HTMLButtonElement>(null);
  const roleSwitcherRef = useRef<HTMLButtonElement>(null);
  const roleOptionsRef = useRef<HTMLDivElement>(null);
  const [roleOptionsOpen, setRoleOptionsOpen] = useState(false);
  const items = phoneItemsFor(user?.role);
  const showGuidance = user?.role !== 'driver' && !items.some((item) => item.path === '/guidance');

  useEffect(() => {
    if (!open) setRoleOptionsOpen(false);
  }, [open]);

  useEffect(() => {
    if (roleOptionsOpen) {
      roleOptionsRef.current?.querySelector<HTMLButtonElement>('[aria-selected="true"]')?.focus();
    }
  }, [roleOptionsOpen]);

  useEffect(() => {
    if (!open) return;

    const menuButton = menuButtonRef.current;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    closeRef.current?.focus();

    const onKeyDown = (event: globalThis.KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault();
        onClose();
        return;
      }
      if (event.key !== 'Tab' || !drawerRef.current) return;

      const focusable = Array.from(
        drawerRef.current.querySelectorAll<HTMLElement>(
          'button:not(:disabled), a[href], input:not(:disabled), select:not(:disabled), textarea:not(:disabled), [tabindex]:not([tabindex="-1"])',
        ),
      );
      if (focusable.length === 0) {
        event.preventDefault();
        drawerRef.current.focus();
        return;
      }

      const first = focusable[0]!;
      const last = focusable[focusable.length - 1]!;
      if (!drawerRef.current.contains(document.activeElement)) {
        event.preventDefault();
        first.focus();
      } else if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    };

    document.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('keydown', onKeyDown);
      document.body.style.overflow = previousOverflow;
      menuButton?.focus();
    };
  }, [menuButtonRef, onClose, open]);

  function openPath(path: string): void {
    navigate(path);
    onClose();
  }

  function handleRoleOptionsKeyDown(event: ReactKeyboardEvent<HTMLDivElement>): void {
    if (event.key === 'Escape') {
      event.preventDefault();
      event.stopPropagation();
      setRoleOptionsOpen(false);
      roleSwitcherRef.current?.focus();
      return;
    }

    const options = Array.from(
      event.currentTarget.querySelectorAll<HTMLButtonElement>('[role="option"]'),
    );
    const currentIndex = options.findIndex((option) => option === document.activeElement);
    let nextIndex = currentIndex;

    if (event.key === 'ArrowDown') nextIndex = (currentIndex + 1) % options.length;
    else if (event.key === 'ArrowUp')
      nextIndex = (currentIndex - 1 + options.length) % options.length;
    else if (event.key === 'Home') nextIndex = 0;
    else if (event.key === 'End') nextIndex = options.length - 1;
    else return;

    event.preventDefault();
    options[nextIndex]?.focus();
  }

  return (
    <div
      className={`mobile-menu-drawer${open ? ' mobile-menu-drawer--open' : ''}`}
      aria-hidden={!open}
    >
      <div
        className="mobile-menu-drawer__backdrop"
        data-testid="mobile-menu-backdrop"
        onClick={onClose}
      />
      <aside
        ref={drawerRef}
        id="mobile-menu-drawer"
        className="mobile-menu-drawer__panel"
        role="dialog"
        aria-modal={open || undefined}
        aria-labelledby="mobile-menu-title"
        tabIndex={-1}
      >
        <div className="mobile-menu-drawer__header">
          <div className="mobile-menu-drawer__identity">
            <h2 id="mobile-menu-title">Menu</h2>
            {user ? (
              <>
                <strong>{displayNameFromEmail(user.email)}</strong>
                <span>{roleLabel(user.role)}</span>
              </>
            ) : null}
          </div>
          <button
            ref={closeRef}
            type="button"
            className="mobile-menu-drawer__close"
            aria-label="Close menu"
            onClick={onClose}
          >
            <X size={20} aria-hidden="true" />
          </button>
        </div>

        {open && sampleRole ? (
          <div className="mobile-menu-drawer__role-switcher">
            <span id="mobile-sample-role-label" className="mobile-menu-drawer__role-label">
              Switch sample role
            </span>
            <button
              ref={roleSwitcherRef}
              type="button"
              className="mobile-menu-drawer__role-trigger"
              aria-labelledby="mobile-sample-role-label"
              aria-describedby="mobile-sample-role-current"
              aria-haspopup="listbox"
              aria-expanded={roleOptionsOpen}
              aria-controls={roleOptionsOpen ? 'mobile-sample-role-options' : undefined}
              onClick={() => setRoleOptionsOpen((value) => !value)}
              onKeyDown={(event) => {
                if (event.key === 'ArrowDown' && !roleOptionsOpen) {
                  event.preventDefault();
                  setRoleOptionsOpen(true);
                }
              }}
            >
              <span id="mobile-sample-role-current">{SAMPLE_ROLE_LABELS[sampleRole]}</span>
              <CaretDown size={20} aria-hidden="true" />
            </button>
            {roleOptionsOpen ? (
              <div
                ref={roleOptionsRef}
                id="mobile-sample-role-options"
                className="mobile-menu-drawer__role-options"
                role="listbox"
                aria-labelledby="mobile-sample-role-label"
                onKeyDown={handleRoleOptionsKeyDown}
              >
                {SAMPLE_ROLES.map((role) => (
                  <button
                    key={role}
                    type="button"
                    className="mobile-menu-drawer__role-option"
                    role="option"
                    aria-selected={role === sampleRole}
                    onClick={() => {
                      setRoleOptionsOpen(false);
                      roleSwitcherRef.current?.focus();
                      if (role !== sampleRole) void loginSample(role, false);
                    }}
                  >
                    {SAMPLE_ROLE_LABELS[role]}
                    {role === sampleRole ? <Check size={20} aria-hidden="true" /> : null}
                  </button>
                ))}
              </div>
            ) : null}
          </div>
        ) : null}

        <nav className="mobile-menu-drawer__nav" aria-label="Main navigation">
          {items.map((item) => (
            <button
              key={item.label}
              type="button"
              aria-label={item.label}
              aria-current={isCurrentNav(location.pathname, item) ? 'page' : undefined}
              onClick={() => openPath(item.path)}
            >
              <span aria-hidden="true">{item.icon}</span>
              <span>{phoneLabelFor(item.label)}</span>
            </button>
          ))}
        </nav>

        <nav className="mobile-menu-drawer__secondary" aria-label="More options">
          <button type="button" onClick={() => openPath('/settings')}>
            <Gear size={20} aria-hidden="true" />
            <span>Settings</span>
          </button>
          {showGuidance ? (
            <button type="button" onClick={() => openPath('/guidance')}>
              <Wrench size={20} aria-hidden="true" />
              <span>Help / Support</span>
            </button>
          ) : null}
          <button
            type="button"
            onClick={() => {
              onClose();
              signOut();
            }}
          >
            <SignOut size={20} aria-hidden="true" />
            <span>Log out</span>
          </button>
        </nav>
      </aside>
    </div>
  );
}
