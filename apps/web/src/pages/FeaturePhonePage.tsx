import { useCallback, useEffect, useRef, useState } from 'react';
import { buildUssdSession, USSD_SAMPLE_CASE, ussdReply } from '../ussdSession';
import { PageHeader } from '../ui';

const KEYS = ['1', '2', '3', '4', '5', '6', '7', '8', '9', '*', '0', '#'] as const;

export function FeaturePhonePage() {
  const [dialled, setDialled] = useState('');
  const [log, setLog] = useState<string[]>([]);
  const [sessionStarted, setSessionStarted] = useState(false);
  const [message, setMessage] = useState('');
  const logRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (logRef.current) logRef.current.scrollTop = logRef.current.scrollHeight;
  }, [log]);

  const end = useCallback(() => {
    setDialled('');
    setLog([]);
    setSessionStarted(false);
    setMessage('');
  }, []);

  const send = useCallback(() => {
    setMessage('');
    if (!sessionStarted) {
      if (dialled.trim().toUpperCase() !== USSD_SAMPLE_CASE.shortcode) {
        setMessage(`Use the sample shortcode ${USSD_SAMPLE_CASE.shortcode}.`);
        return;
      }
      setLog([...buildUssdSession(USSD_SAMPLE_CASE)]);
      setDialled('');
      setSessionStarted(true);
      return;
    }

    const reply = dialled.trim();
    if (reply === '0') {
      end();
      return;
    }
    const response = ussdReply(USSD_SAMPLE_CASE, reply);
    if (!response) {
      setMessage('Choose 1 for an SMS copy, 2 for the agent counter, or 0 to end.');
      return;
    }
    setLog((current) => [...current, response]);
    setDialled('');
  }, [dialled, end, sessionStarted]);

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (
        event.target instanceof HTMLInputElement ||
        event.target instanceof HTMLTextAreaElement ||
        event.target instanceof HTMLSelectElement
      ) {
        return;
      }
      const focusedButton = event.target instanceof HTMLButtonElement;
      if (!focusedButton && event.key.length === 1 && /^[a-z0-9*#]$/i.test(event.key)) {
        event.preventDefault();
        setDialled((value) => `${value}${event.key.toUpperCase()}`);
      }
      if (event.key === 'Backspace') {
        event.preventDefault();
        setDialled((value) => value.slice(0, -1));
      }
      if (event.key === 'Enter' && !focusedButton) {
        event.preventDefault();
        send();
      }
      if (event.key === 'Escape') end();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [end, send]);

  return (
    <section className="page feature-phone-page" aria-label="Feature phone USSD simulator">
      <PageHeader
        title="Feature phone (USSD)"
        description="Type the documented sample shortcode or use the keypad."
        badges={[{ label: 'Simulated', tone: 'warning' }]}
      />
      <p className="honesty-label" role="note">
        Simulated USSD. No live Zamtel integration.
      </p>
      <p className="provenance">
        Sample shortcode placeholder only: <code>{USSD_SAMPLE_CASE.shortcode}</code>. Not a live
        Zamtel code.
      </p>
      <div className="feature-phone" data-testid="feature-phone">
        <div className="feature-phone__speaker" aria-hidden="true" />
        <div
          className="feature-phone__display"
          aria-live="polite"
          aria-label="USSD session display"
        >
          <div className="feature-phone__dialled" data-testid="dialled">
            {dialled || (sessionStarted ? 'Reply 1, 2 or 0' : 'Enter shortcode')}
          </div>
          <div className="feature-phone__log" ref={logRef} data-testid="session-log">
            {log.length === 0 ? (
              <p>Dial {USSD_SAMPLE_CASE.shortcode} to start.</p>
            ) : (
              log.map((line, index) => <p key={`${line}-${index}`}>{line}</p>)
            )}
          </div>
          {message ? <p role="status">{message}</p> : null}
        </div>
        <div className="feature-phone__controls">
          <button
            type="button"
            aria-label="Backspace"
            onClick={() => setDialled((value) => value.slice(0, -1))}
          >
            ←
          </button>
          <button
            type="button"
            aria-label="Clear"
            onClick={() => {
              setDialled('');
              setMessage('');
            }}
          >
            Clear
          </button>
        </div>
        <div className="feature-phone__keypad" aria-label="Feature phone keypad">
          {KEYS.map((key) => (
            <button
              key={key}
              type="button"
              aria-label={`Key ${key}`}
              onClick={() => setDialled((value) => `${value}${key}`)}
            >
              {key}
            </button>
          ))}
        </div>
        <div className="feature-phone__call-controls">
          <button
            type="button"
            className="feature-phone__send"
            aria-label="Send USSD"
            onClick={send}
          >
            Call / Send
          </button>
          <button
            type="button"
            className="feature-phone__end"
            aria-label="End USSD session"
            onClick={end}
          >
            End
          </button>
        </div>
      </div>
    </section>
  );
}

export function ZamtelAgentCheckPage() {
  const [nrc, setNrc] = useState('');
  const [reference, setReference] = useState('');
  const [submitted, setSubmitted] = useState(false);
  const [receiptQueued, setReceiptQueued] = useState(false);
  const valid = nrc.trim().length >= 3 && reference.trim().length >= 3;

  return (
    <section className="page" aria-label="Zamtel agent-assisted status check">
      <PageHeader
        title="Zamtel agent-assisted check"
        description="Counter-screen simulation for the sample case."
        badges={[{ label: 'Mock', tone: 'warning' }]}
      />
      <p className="honesty-label" role="note">
        Same agent who registers your SIM. Simulated. No live Zamtel integration.
      </p>
      <form
        className="agent-check"
        noValidate
        onSubmit={(event) => {
          event.preventDefault();
          setSubmitted(true);
        }}
      >
        <label>
          NRC
          <input
            value={nrc}
            onChange={(event) => {
              setNrc(event.target.value);
              setSubmitted(false);
            }}
            aria-invalid={submitted && nrc.trim().length < 3}
            required
          />
        </label>
        <label>
          Case reference
          <input
            value={reference}
            onChange={(event) => {
              setReference(event.target.value);
              setSubmitted(false);
            }}
            aria-invalid={submitted && reference.trim().length < 3}
            required
          />
        </label>
        <button type="submit">Check status</button>
      </form>
      {submitted && valid ? (
        <>
          <dl className="agent-check__result">
            <dt>Status</dt>
            <dd>{USSD_SAMPLE_CASE.stage}</dd>
            <dt>Next step</dt>
            <dd>{USSD_SAMPLE_CASE.nextStep}</dd>
            <dt>Amount due</dt>
            <dd>{USSD_SAMPLE_CASE.amountLabel}</dd>
          </dl>
          <div className="agent-check__receipt">
            <button type="button" onClick={() => window.print()}>
              Print simulated receipt
            </button>
            <button type="button" onClick={() => setReceiptQueued(true)}>
              Queue SMS receipt
            </button>
          </div>
          {receiptQueued ? <p role="status">Simulated receipt queued. No SMS was sent.</p> : null}
        </>
      ) : submitted ? (
        <p role="alert">Enter an NRC and case reference.</p>
      ) : null}
    </section>
  );
}
