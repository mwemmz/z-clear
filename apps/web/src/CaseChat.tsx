import { useCallback, useEffect, useRef, useState } from 'react';
import { api, isSampleToken, messageOf, type CaseMessage, type CaseThread } from './api';
import { formatDateTime } from './presentation';
import { Button, StatePanel } from './ui';

interface Props {
  token: string;
  caseId: string;
  /** Load and refresh only while the Messages tab is open. */
  active: boolean;
}

const REFRESH_MS = 20_000;
const MAX_LENGTH = 1000;

const AUTHOR_LABELS: Record<CaseMessage['author'], string> = {
  importer: 'Importer',
  agency: 'Agency',
  operations: 'Operations',
};

/**
 * One shared thread per case: the importer, the appointed agency and operations
 * all read and write the same record. Plain text only. There is no push, SMS or
 * email alert, so the thread refreshes while the tab is open.
 */
export function CaseChat({ token, caseId, active }: Props) {
  const [thread, setThread] = useState<CaseThread | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [draft, setDraft] = useState('');
  const [busy, setBusy] = useState(false);
  const listRef = useRef<HTMLOListElement | null>(null);
  const sample = isSampleToken(token);

  const load = useCallback(async (): Promise<void> => {
    try {
      setThread(await api.getCaseMessages(token, caseId));
      setError(null);
    } catch (cause) {
      setError(messageOf(cause));
    }
  }, [token, caseId]);

  useEffect(() => {
    setThread(null);
    setError(null);
  }, [token, caseId]);

  useEffect(() => {
    if (!active) return undefined;
    void load();
    const timer = window.setInterval(() => {
      if (document.visibilityState === 'visible') void load();
    }, REFRESH_MS);
    return () => window.clearInterval(timer);
  }, [active, load]);

  const count = thread?.messages.length ?? 0;
  useEffect(() => {
    const list = listRef.current;
    if (list) list.scrollTop = list.scrollHeight;
  }, [count]);

  async function send(): Promise<void> {
    const body = draft.trim();
    if (!body) return;
    setBusy(true);
    setError(null);
    try {
      setThread(await api.postCaseMessage(token, caseId, body));
      setDraft('');
    } catch (cause) {
      setError(messageOf(cause));
    } finally {
      setBusy(false);
    }
  }

  if (error && !thread) {
    return <StatePanel variant="error" title="Messages unavailable" message={error} />;
  }
  if (!thread) return <p className="hint">Loading messages…</p>;

  return (
    <section className="case-chat card" data-testid="case-chat" aria-labelledby="case-chat-h">
      <h2 id="case-chat-h">Case messages</h2>
      <p className="hint">
        One thread for everyone on this case: the importer, the agency and operations. Messages are
        plain text and kept with the case record. No SMS, email or push alert is sent, so new
        messages appear when you open or refresh this tab.
        {sample ? ' In the sample workspace they stay in this browser session only.' : ''}
      </p>
      {thread.messages.length ? (
        <ol className="case-chat__list" ref={listRef} aria-live="polite" aria-label="Messages">
          {thread.messages.map((message) => (
            <li key={message.id} className="case-chat__item" data-mine={message.mine || undefined}>
              <span className="case-chat__meta">
                {message.mine ? 'You' : AUTHOR_LABELS[message.author]}
                {message.mine ? ` (${AUTHOR_LABELS[message.author].toLowerCase()})` : ''} ·{' '}
                {formatDateTime(message.createdAt) ?? 'Time not recorded'}
              </span>
              <p className="case-chat__body">{message.body}</p>
            </li>
          ))}
        </ol>
      ) : (
        <p className="empty">No messages yet.</p>
      )}
      {thread.canPost ? (
        <form
          className="case-chat__form"
          onSubmit={(event) => {
            event.preventDefault();
            void send();
          }}
        >
          <label htmlFor="case-chat-input">Write a message</label>
          <textarea
            id="case-chat-input"
            value={draft}
            rows={3}
            maxLength={MAX_LENGTH}
            onChange={(event) => setDraft(event.target.value)}
          />
          <div className="case-chat__actions">
            <span className="hint">
              {draft.length}/{MAX_LENGTH}
            </span>
            <Button variant="primary" type="submit" disabled={busy || !draft.trim()}>
              {busy ? 'Sending…' : 'Send message'}
            </Button>
          </div>
          {error ? <p role="alert">{error}</p> : null}
        </form>
      ) : (
        <p className="agent-rating__note">{thread.reason ?? 'Messages are not open yet.'}</p>
      )}
    </section>
  );
}
