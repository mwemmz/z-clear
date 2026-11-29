import { SHIPMENT_STATUS_LABELS, type ShipmentStatus } from '@zclear/shared';
import { useEffect, useState } from 'react';
import { useLocation, useNavigate, useSearchParams } from 'react-router-dom';
import { updatedLabelFor } from '../updatedLabel';
import { CaseForm } from '../CaseForm';
import { useWorkspace } from '../app/WorkspaceContext';
import { CaseSheet } from '../screens';
import { Button, PageHeader, StatePanel, StatusPill, type StatusTone } from '../ui';

function toneFor(stage: ShipmentStatus): StatusTone {
  if (stage === 'on_hold') return 'warning';
  if (stage === 'delivered') return 'success';
  return 'info';
}

function caseQueryFrom(state: unknown): string {
  if (!state || typeof state !== 'object' || !('caseQuery' in state)) return '';
  const value = (state as { caseQuery?: unknown }).caseQuery;
  return typeof value === 'string' ? value.toLowerCase().trim() : '';
}

/** Case ledger: a table on desktop, one card per case on a phone. */
export function CasesPage() {
  const { token, user, shipments, current, actionFor, createCase } = useWorkspace();
  const navigate = useNavigate();
  const location = useLocation();
  const [params, setParams] = useSearchParams();
  const [stage, setStage] = useState('all');
  const [quickView, setQuickView] = useState(false);
  const [query, setQuery] = useState(() => caseQueryFrom(location.state));
  const showForm = params.get('new') === '1';

  useEffect(() => {
    setQuery(caseQueryFrom(location.state));
  }, [location.state]);

  const cases = shipments.filter((item) => {
    const matchesStage = stage === 'all' || item.stage === stage;
    const matchesQuery =
      !query ||
      item.reference.toLowerCase().includes(query) ||
      item.clientName.toLowerCase().includes(query);
    return matchesStage && matchesQuery;
  });

  return (
    <section className="page cases-page" aria-labelledby="cases-heading">
      <PageHeader
        title={user?.role === 'client_viewer' ? 'My cases' : 'Cases'}
        description="Manual case records. Stage changes and messages are never filed with ZRA."
        actions={
          user?.role === 'client_viewer' ? (
            <Button
              variant="primary"
              onClick={() => {
                params.set('new', '1');
                setParams(params);
              }}
            >
              New case
            </Button>
          ) : null
        }
      />

      {showForm && token ? (
        <section className="card case-form-card" aria-label="Open a new case">
          <CaseForm
            token={token}
            onCreated={(shipment) => {
              // createCase navigates to the new case; clearing params here
              // would navigate back to the list and lose that handoff.
              createCase(shipment);
            }}
          />
        </section>
      ) : null}

      <div className="list-controls">
        <label htmlFor="stage-filter">Stage</label>
        <select id="stage-filter" value={stage} onChange={(event) => setStage(event.target.value)}>
          <option value="all">All stages</option>
          {Array.from(new Set(shipments.map((item) => item.stage))).map((item) => (
            <option key={item} value={item}>
              {SHIPMENT_STATUS_LABELS[item]}
            </option>
          ))}
        </select>
      </div>

      {cases.length === 0 ? (
        <StatePanel
          variant="empty"
          title={query || stage !== 'all' ? 'No cases match these filters' : 'No cases here yet'}
          message="Clear a filter or open a new case to start the workflow."
          action={
            <Button
              variant="secondary"
              onClick={() => {
                setStage('all');
                setQuery('');
                setParams({});
              }}
            >
              Clear filters
            </Button>
          }
        />
      ) : (
        <div className="case-queue" data-testid="case-queue">
          <table className="case-table">
            <thead>
              <tr>
                <th scope="col">Reference</th>
                <th scope="col">Client</th>
                <th scope="col">Stage</th>
                <th scope="col">Next action</th>
                <th scope="col">Updated</th>
              </tr>
            </thead>
            <tbody>
              {cases.map((item) => {
                const action = actionFor(item);
                return (
                  <tr key={item.id} data-testid="case-row">
                    <td>
                      <button
                        type="button"
                        className="link-button"
                        onClick={() => navigate(`/cases/${item.id}`)}
                      >
                        {item.reference}
                      </button>
                    </td>
                    <td>{item.clientName}</td>
                    <td>
                      <StatusPill tone={toneFor(item.stage)}>
                        {SHIPMENT_STATUS_LABELS[item.stage]}
                      </StatusPill>
                    </td>
                    <td>{action.label}</td>
                    <td>{updatedLabelFor(item.updatedAt) ?? 'Not recorded'}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>

          <ul className="case-cards">
            {cases.map((item) => {
              const action = actionFor(item);
              return (
                <li key={item.id}>
                  <button
                    type="button"
                    className="mini-case"
                    data-testid="case-row"
                    onClick={() => navigate(`/cases/${item.id}`)}
                  >
                    <span>
                      <span className="mini-case__ref">{item.reference}</span>
                      <span className="mini-case__client">{item.clientName}</span>
                    </span>
                    <span className="mini-case__action">
                      {SHIPMENT_STATUS_LABELS[item.stage]} · {action.label}
                    </span>
                  </button>
                </li>
              );
            })}
          </ul>
        </div>
      )}

      {user?.role === 'client_viewer' && current ? (
        <>
          <Button variant="secondary" onClick={() => setQuickView(true)}>
            Quick view
          </Button>
          {quickView ? (
            <CaseSheet
              open={quickView}
              onClose={() => setQuickView(false)}
              reference={current.reference}
              route={
                current.origin && current.destination
                  ? `${current.origin} → ${current.destination}`
                  : 'Route not recorded'
              }
              stage={current.stage}
              documentsReady={0}
              documentsTotal={0}
              availableSections={['documents', 'review', 'payments']}
              onJump={(section) => {
                setQuickView(false);
                navigate(`/cases/${current.id}/${section}`);
              }}
            >
              <p className="hint">Each tab opens a dedicated case page with the current details.</p>
            </CaseSheet>
          ) : null}
        </>
      ) : null}
    </section>
  );
}
