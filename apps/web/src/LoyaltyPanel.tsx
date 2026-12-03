import { Gift, X } from '@phosphor-icons/react';
import { useEffect, useRef } from 'react';
import { LoyaltyContent } from './LoyaltyContent';
import { Button } from './ui';

interface Props {
  open: boolean;
  onClose: () => void;
  token: string;
  role: string;
  isSample: boolean;
}

/** Right-side secondary panel wrapping the shared programme facts. */
export function LoyaltyPanel({ open, onClose, token, role, isSample }: Props) {
  const dialogRef = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (dialog && open && !dialog.open) {
      if (typeof dialog.showModal === 'function') dialog.showModal();
      else dialog.setAttribute('open', '');
    }

    if (!open) return;
    return () => {
      document.querySelector<HTMLButtonElement>('[data-testid="loyalty-open"]')?.focus();
    };
  }, [open]);

  function requestClose(): void {
    const dialog = dialogRef.current;
    if (dialog?.open) {
      if (typeof dialog.close === 'function') dialog.close();
      else dialog.removeAttribute('open');
    }
    onClose();
  }

  return (
    <dialog
      ref={dialogRef}
      className="loyalty-panel"
      data-testid="loyalty-panel"
      aria-labelledby="loyalty-panel-title"
      onClick={(event) => {
        if (event.target === dialogRef.current) requestClose();
      }}
      onCancel={(event) => {
        event.preventDefault();
        requestClose();
      }}
    >
      <header className="loyalty-panel__header">
        <div>
          <span className="eyebrow">Side panel</span>
          <h2 id="loyalty-panel-title">
            <Gift size={20} aria-hidden="true" /> Points & referrals
          </h2>
        </div>
        <Button variant="icon" iconOnly aria-label="Close programme panel" onClick={requestClose}>
          <X size={20} aria-hidden="true" />
        </Button>
      </header>

      <div className="loyalty-panel__body">
        <LoyaltyContent token={token} role={role} isSample={isSample} />
      </div>
    </dialog>
  );
}
