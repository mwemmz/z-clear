import { SHIPMENT_STATUS_LABELS, type ShipmentStatus } from '@zclear/shared';
import { useEffect, useState } from 'react';
import { useLocation, useNavigate, useSearchParams } from 'react-router-dom';
import { updatedLabelFor } from '../updatedLabel';
import { CaseForm } from '../CaseForm';
import { useWorkspace } from '../app/WorkspaceContext';
import { cropForRole } from '../config/photoStory';
import { Frame } from '../photo/Frame';
import { CaseSheet } from '../screens';
import { Button, StatePanel, StatusPill, type StatusTone } from '../ui';
import { IsometricParcel, VehicleThumb } from '../visuals/LogisticsVisuals';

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

/** Case ledger: visual fleet cards + table on desktop, Frame stage-and-sheet layout. */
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

  const stageOptions = Array.from(new Set(shipments.map((item) => item.stage)));

  const cockpit = (
    <div className="visual-stage-banner">
      <div className="visual-stage-banner__copy">
        <span className="eyebrow">Shipment &amp; clearance queue</span>
        <h2 id="cases-heading" style={{ margin: 0 }}>
          {user?.role === 'client_viewer' ? 'My cases' : 'Cases'}
        </h2>
        <p style={{ margin: 0, color: 'var(--text-muted)', fontSize: 'var(--text-sm)' }}>
          Manual case records. Stage changes and messages are never filed with ZRA.
        </p>
      </div>
      <div className="visual-stage-banner__actions">
        {user?.role === 'client_viewer' ? (
          <Button
            variant="primary"
            onClick={() => {
              params.set('new', '1');
              setParams(params);
            }}
          >
            New case
          </Button>
        ) : null}
        <IsometricParcel className="visual-stage-banner__art" />
      </div>
    </div>
  );

  return (
    <section className="page cases-page" aria-labelledby="cases-heading">
      <Frame
        photo={cropForRole(user?.role)}
        stageVariant="strip"
        className="page-frame page-frame--compact"
        cockpit={cockpit}
      >
        {showForm && token ? (
          <section className="card case-form-card" aria-label="Open a new case">
            <CaseForm
              token={token}
              onCreated={(shipment) => {
                createCase(shipment);
              }}
            />
          </section>
        ) : null}

        <div className="cases-toolbar">
          <div className="cases-filter-scroll">
            <div className="pill-filter-bar" role="group" aria-label="Filter by stage">
              <button
                type="button"
                className={`pill-filter${stage === 'all' ? ' pill-filter--active' : ''}`}
                onClick={() => setStage('all')}
              >
                All ({shipments.length})
              </button>
              {stageOptions.map((item) => (
                <button
                  key={item}
                  type="button"
                  className={`pill-filter${stage === item ? ' pill-filter--active' : ''}`}
                  onClick={() => setStage(item)}
                >
                  {SHIPMENT_STATUS_LABELS[item]}
                </button>
              ))}
            </div>
          </div>

          <div className="list-controls" style={{ margin: 0 }}>
            <label htmlFor="stage-filter">Stage</label>
            <select
              id="stage-filter"
              value={stage}
              onChange={(event) => setStage(event.target.value)}
            >
              <option value="all">All stages</option>
              {stageOptions.map((item) => (
                <option key={item} value={item}>
                  {SHIPMENT_STATUS_LABELS[item]}
                </option>
              ))}
            </select>
          </div>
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
            <div className="visual-case-grid">
              {cases.map((item) => {
                const action = actionFor(item);
                const selected = current?.id === item.id;
                return (
                  <button
                    key={`card-${item.id}`}
                    type="button"
                    className={`visual-case-card${selected ? ' visual-case-card--selected' : ''}`}
                    onClick={() => navigate(`/cases/${item.id}`)}
                  >
                    <div className="visual-case-card__top">
                      <span className="visual-case-card__ref">{item.reference}</span>
                      <StatusPill tone={toneFor(item.stage)}>
                        {SHIPMENT_STATUS_LABELS[item.stage]}
                      </StatusPill>
                    </div>
                    <p className="visual-case-card__client">{item.clientName}</p>
                    <div className="visual-case-card__vehicle">
                      <VehicleThumb
                        kind={
                          item.stage === 'delivered' || item.stage === 'in_transit' ? 'van' : 'semi'
                        }
                      />
                    </div>
                    <div className="visual-case-card__footer">
                      <strong>{action.label}</strong>
                      <span className="visual-case-card__updated">
                        {updatedLabelFor(item.updatedAt) ?? 'Not recorded'}
                      </span>
                    </div>
                  </button>
                );
              })}
            </div>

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
                <p className="hint">
                  Each tab opens a dedicated case page with the current details.
                </p>
              </CaseSheet>
            ) : null}
          </>
        ) : null}
      </Frame>
    </section>
  );
}
