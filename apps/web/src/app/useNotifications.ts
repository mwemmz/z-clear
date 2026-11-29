import { useEffect, useState } from 'react';
import { api, messageOf, type NotificationView } from '../api';

/** Shared outbox read for the bell and the Notifications page. */
export function useNotifications(token: string): {
  items: NotificationView[];
  error: string | null;
  busy: boolean;
} {
  const [items, setItems] = useState<NotificationView[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(Boolean(token));

  useEffect(() => {
    if (!token) return;
    let cancelled = false;
    void (async () => {
      try {
        const result = await api.listNotifications(token);
        if (!cancelled) {
          setItems(result);
          setError(null);
        }
      } catch (cause) {
        if (!cancelled) setError(messageOf(cause));
      } finally {
        if (!cancelled) setBusy(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [token]);

  return { items, error, busy };
}
