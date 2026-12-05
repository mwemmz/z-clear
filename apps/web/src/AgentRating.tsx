import { useEffect, useState } from 'react';
import { api, messageOf, type CaseAgentRating } from './api';
import { Button, StatePanel } from './ui';

interface Props {
  token: string;
  caseId: string;
}

const LABELS = ['Poor', 'Fair', 'Good', 'Very good', 'Excellent'];

/** Importer rates the appointed agent once, after the case is delivered. */
export function AgentRating({ token, caseId }: Props) {
  const [view, setView] = useState<CaseAgentRating | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [score, setScore] = useState(0);
  const [comment, setComment] = useState('');
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    let active = true;
    setView(null);
    setError(null);
    api
      .getCaseAgentRating(token, caseId)
      .then((next) => {
        if (active) setView(next);
      })
      .catch((cause: unknown) => {
        if (active) setError(messageOf(cause));
      });
    return () => {
      active = false;
    };
  }, [token, caseId]);

  async function submit(): Promise<void> {
    if (score < 1) return;
    setBusy(true);
    setError(null);
    try {
      setView(await api.rateAgent(token, caseId, { rating: score, comment: comment.trim() }));
    } catch (cause) {
      setError(messageOf(cause));
    } finally {
      setBusy(false);
    }
  }

  if (error && !view) {
    return <StatePanel variant="error" title="Rating unavailable" message={error} />;
  }
  if (!view) return null;

  const title = view.agencyName ? `Rate ${view.agencyName}` : 'Rate your agent';

  return (
    <section className="agent-rating" data-testid="agent-rating" aria-labelledby="agent-rating-h">
      <h3 id="agent-rating-h">{title}</h3>
      {view.rating ? (
        <div data-testid="agent-rating-done">
          <p className="agent-rating__stars" role="img" aria-label={`${view.rating.rating} of 5`}>
            {'★'.repeat(view.rating.rating)}
            <span aria-hidden="true">{'☆'.repeat(5 - view.rating.rating)}</span>
          </p>
          <p>Thanks, your rating is recorded. {view.rating.comment}</p>
        </div>
      ) : !view.canRate ? (
        <p className="agent-rating__note">{view.reason ?? 'Ratings are not open for this case.'}</p>
      ) : (
        <form
          onSubmit={(event) => {
            event.preventDefault();
            void submit();
          }}
        >
          <fieldset className="agent-rating__scale">
            <legend>How did the agent handle this case?</legend>
            {LABELS.map((label, index) => (
              <label key={label} data-on={score === index + 1 || undefined}>
                <input
                  type="radio"
                  name="agent-rating"
                  value={index + 1}
                  checked={score === index + 1}
                  onChange={() => setScore(index + 1)}
                />
                <span>{index + 1}</span>
                <small>{label}</small>
              </label>
            ))}
          </fieldset>
          <label className="agent-rating__comment">
            Comment (optional)
            <textarea
              value={comment}
              maxLength={500}
              rows={3}
              onChange={(event) => setComment(event.target.value)}
            />
          </label>
          {error ? <p role="alert">{error}</p> : null}
          <Button variant="primary" type="submit" disabled={busy || score < 1}>
            {busy ? 'Saving…' : 'Submit rating'}
          </Button>
        </form>
      )}
    </section>
  );
}
