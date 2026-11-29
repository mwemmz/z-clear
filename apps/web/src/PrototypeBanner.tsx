import { Info, X } from '@phosphor-icons/react';
import { useState } from 'react';
import { Button } from './ui';

const DISMISSED_KEY = 'zclear_prototype_banner_dismissed';

/** One dismissible banner states what this workspace is and is not. */
export function PrototypeBanner() {
  const [dismissed, setDismissed] = useState(() => {
    try {
      return sessionStorage.getItem(DISMISSED_KEY) === '1';
    } catch {
      return false;
    }
  });

  if (dismissed) return null;

  return (
    <div className="prototype-banner" data-testid="prototype-banner" role="note">
      <Info size={20} aria-hidden="true" />
      <p>
        <strong>Prototype workspace.</strong> Sample or manually recorded data only. Customs happens
        in ASYCUDA World; nothing here is filed with ZRA.
      </p>
      <Button
        variant="icon"
        iconOnly
        aria-label="Dismiss prototype notice"
        onClick={() => {
          try {
            sessionStorage.setItem(DISMISSED_KEY, '1');
          } catch {
            // The notice still closes for this render.
          }
          setDismissed(true);
        }}
      >
        <X size={20} aria-hidden="true" />
      </Button>
    </div>
  );
}
