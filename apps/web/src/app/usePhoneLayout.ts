import { useEffect, useState } from 'react';

const PHONE_LAYOUT_QUERY = '(max-width: 63.99rem)';

/** Phone and tablet layouts use the bottom bar; desktop uses the sidebar. */
export function usePhoneLayout(): boolean {
  const [phone, setPhone] = useState(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return false;
    return window.matchMedia(PHONE_LAYOUT_QUERY).matches;
  });

  useEffect(() => {
    if (!window.matchMedia) return;
    const media = window.matchMedia(PHONE_LAYOUT_QUERY);
    const update = () => setPhone(media.matches);
    update();
    if (media.addEventListener) {
      media.addEventListener('change', update);
      return () => media.removeEventListener('change', update);
    }
    media.addListener(update);
    return () => media.removeListener(update);
  }, []);

  return phone;
}
