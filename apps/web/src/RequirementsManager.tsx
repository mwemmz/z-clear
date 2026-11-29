import { useEffect, useState, type FormEvent } from 'react';
import { api, messageOf, type RequirementUpdate, type RequirementView } from './api';
import { Button } from './ui';
import { StatePanel } from './ui/StatePanel';

type ShipmentType = RequirementView['shipmentType'];
type CaseKind = NonNullable<RequirementView['caseKind']>;
type VerificationStatus = RequirementView['verificationStatus'];

interface FormState {
  shipmentType: ShipmentType;
  caseKind: CaseKind | '';
  docType: string;
  label: string;
  isMandatory: boolean;
  sortOrder: string;
  sourceUrl: string;
  effectiveDate: string;
  verificationStatus: VerificationStatus;
  isActive: boolean;
}

const BLANK_FORM: FormState = {
  shipmentType: 'import',
  caseKind: '',
  docType: '',
  label: '',
  isMandatory: true,
  sortOrder: '0',
  sourceUrl: '',
  effectiveDate: '',
  verificationStatus: 'NEEDS_VERIFICATION',
  isActive: true,
};

function formFrom(item: RequirementView): FormState {
  return {
    shipmentType: item.shipmentType,
    caseKind: item.caseKind ?? '',
    docType: item.docType,
    label: item.label,
    isMandatory: item.isMandatory,
    sortOrder: String(item.sortOrder),
    sourceUrl: item.sourceUrl ?? '',
    effectiveDate: item.effectiveDate ?? '',
    verificationStatus: item.verificationStatus,
    isActive: item.isActive,
  };
}

/**
 * Agency-owned checklist rules. Every row comes from the tenant-scoped
 * requirements API; nothing here is a ZRA list and no filing is attempted.
 */
export function RequirementsManager({ token, canManage }: { token: string; canManage: boolean }) {
  const [items, setItems] = useState<RequirementView[]>([]);
  const [shipmentType, setShipmentType] = useState<ShipmentType | ''>('');
  const [caseKind, setCaseKind] = useState<CaseKind | ''>('');
  const [refreshKey, setRefreshKey] = useState(0);
  const [busy, setBusy] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [editing, setEditing] = useState<RequirementView | 'new' | null>(null);
  const [form, setForm] = useState<FormState>(BLANK_FORM);
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [confirmingId, setConfirmingId] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    void (async () => {
      try {
        const result = await api.listRequirements(token, {
          ...(shipmentType ? { shipmentType } : {}),
          ...(caseKind ? { caseKind } : {}),
        });
        if (!cancelled) {
          setItems(result);
          setError(null);
        }
      } catch (cause) {
        if (!cancelled) {
          setItems([]);
          setError(messageOf(cause));
        }
      } finally {
        if (!cancelled) setBusy(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [token, shipmentType, caseKind, refreshKey]);

  function refresh(): void {
    setBusy(true);
    setRefreshKey((value) => value + 1);
  }

  function openCreate(): void {
    setForm(BLANK_FORM);
    setFormError(null);
    setEditing('new');
  }

  function openEdit(item: RequirementView): void {
    setForm(formFrom(item));
    setFormError(null);
    setEditing(item);
  }

  function change<K extends keyof FormState>(key: K, value: FormState[K]): void {
    setForm((current) => ({ ...current, [key]: value }));
  }

  async function save(event: FormEvent<HTMLFormElement>): Promise<void> {
    event.preventDefault();
    const label = form.label.trim();
    const docType = form.docType.trim();
    if (!label || !docType) {
      setFormError('Add a label and a lower-case document type.');
      return;
    }
    if (!/^[a-z0-9_]+$/.test(docType)) {
      setFormError('Document type may use lower-case letters, numbers and underscores.');
      return;
    }
    if (form.verificationStatus === 'VERIFIED' && !form.sourceUrl.trim()) {
      setFormError('A verified rule needs a source link.');
      return;
    }

    setSaving(true);
    setFormError(null);
    try {
      const editable = {
        label,
        isMandatory: form.isMandatory,
        sortOrder: Number(form.sortOrder) || 0,
        verificationStatus: form.verificationStatus,
      };
      if (editing === 'new') {
        await api.createRequirement(token, {
          ...editable,
          shipmentType: form.shipmentType,
          docType,
          ...(form.caseKind ? { caseKind: form.caseKind } : {}),
          ...(form.sourceUrl.trim() ? { sourceUrl: form.sourceUrl.trim() } : {}),
          ...(form.effectiveDate ? { effectiveDate: form.effectiveDate } : {}),
        });
      } else if (editing) {
        // The API rejects immutable fields; PATCH only accepts editable ones.
        const update: RequirementUpdate = {
          ...editable,
          isActive: form.isActive,
          sourceUrl: form.sourceUrl.trim() || null,
          effectiveDate: form.effectiveDate || null,
        };
        await api.updateRequirement(token, editing.id, update);
      }
      setEditing(null);
      refresh();
    } catch (cause) {
      setFormError(messageOf(cause));
    } finally {
      setSaving(false);
    }
  }

  async function remove(item: RequirementView): Promise<void> {
    setSaving(true);
    setFormError(null);
    try {
      await api.deleteRequirement(token, item.id);
      setConfirmingId(null);
      refresh();
    } catch (cause) {
      setFormError(messageOf(cause));
    } finally {
      setSaving(false);
    }
  }

  return (
    <section className="card workflow" aria-labelledby="requirements-heading">
      <div className="page-header">
        <div className="page-header__copy">
          <h2 id="requirements-heading">Checklist rules</h2>
          <p>
            Configured by your agency. No ZRA document list is seeded; confirm each rule with ZRA
            before treating it as official.
          </p>
        </div>
        {canManage && (
          <div className="page-header__actions">
            <Button variant="primary" onClick={openCreate} data-testid="add-requirement">
              Add requirement
            </Button>
          </div>
        )}
      </div>

      <div className="list-controls">
        <label htmlFor="requirement-shipment-type">Shipment</label>
        <select
          id="requirement-shipment-type"
          data-testid="requirement-shipment-filter"
          value={shipmentType}
          onChange={(event) => setShipmentType(event.target.value as ShipmentType | '')}
        >
          <option value="">All</option>
          <option value="import">Import</option>
          <option value="export">Export</option>
          <option value="transit">Transit</option>
        </select>
        <label htmlFor="requirement-case-kind">Case</label>
        <select
          id="requirement-case-kind"
          data-testid="requirement-case-filter"
          value={caseKind}
          onChange={(event) => setCaseKind(event.target.value as CaseKind | '')}
        >
          <option value="">All</option>
          <option value="vehicle">Vehicle</option>
          <option value="goods">Goods</option>
        </select>
      </div>

      {formError && (
        <p className="alert" role="alert">
          {formError}
        </p>
      )}

      {editing && (
        <form className="workflow__form" data-testid="requirement-form" onSubmit={save}>
          <h3>{editing === 'new' ? 'Add requirement' : `Edit ${editing.label}`}</h3>
          <label>
            Label
            <input
              required
              value={form.label}
              onChange={(event) => change('label', event.target.value)}
            />
          </label>
          {editing === 'new' ? (
            <>
              <label>
                Document type
                <input
                  required
                  pattern="[a-z0-9_]+"
                  value={form.docType}
                  onChange={(event) => change('docType', event.target.value)}
                />
              </label>
              <label>
                Shipment
                <select
                  value={form.shipmentType}
                  onChange={(event) => change('shipmentType', event.target.value as ShipmentType)}
                >
                  <option value="import">Import</option>
                  <option value="export">Export</option>
                  <option value="transit">Transit</option>
                </select>
              </label>
              <label>
                Case
                <select
                  value={form.caseKind}
                  onChange={(event) => change('caseKind', event.target.value as CaseKind | '')}
                >
                  <option value="">All cases</option>
                  <option value="vehicle">Vehicle</option>
                  <option value="goods">Goods</option>
                </select>
              </label>
            </>
          ) : (
            <p className="hint" data-testid="requirement-scope">
              {form.docType} applies to {form.shipmentType}
              {form.caseKind ? ` ${form.caseKind}` : ' all cases'}. Scope and document type are
              fixed after creation.
            </p>
          )}
          <label>
            Order
            <input
              type="number"
              min="0"
              max="10000"
              value={form.sortOrder}
              onChange={(event) => change('sortOrder', event.target.value)}
            />
          </label>
          <label>
            Verification
            <select
              value={form.verificationStatus}
              onChange={(event) =>
                change('verificationStatus', event.target.value as VerificationStatus)
              }
            >
              <option value="NEEDS_VERIFICATION">Needs verification</option>
              <option value="VERIFIED">Verified with source</option>
            </select>
          </label>
          <label>
            Source link
            <input
              type="url"
              value={form.sourceUrl}
              onChange={(event) => change('sourceUrl', event.target.value)}
            />
          </label>
          <label>
            Effective date
            <input
              type="date"
              value={form.effectiveDate}
              onChange={(event) => change('effectiveDate', event.target.value)}
            />
          </label>
          <label className="requirement-check">
            <input
              type="checkbox"
              checked={form.isMandatory}
              onChange={(event) => change('isMandatory', event.target.checked)}
            />
            Mandatory
          </label>
          {editing !== 'new' && (
            <label className="requirement-check">
              <input
                type="checkbox"
                checked={form.isActive}
                onChange={(event) => change('isActive', event.target.checked)}
              />
              Active
            </label>
          )}
          <div className="page-header__actions">
            <Button type="submit" variant="primary" loading={saving}>
              Save requirement
            </Button>
            <Button onClick={() => setEditing(null)} disabled={saving}>
              Cancel
            </Button>
          </div>
        </form>
      )}

      {busy && (
        <StatePanel
          variant="loading"
          title="Loading requirements"
          message="Checking this agency's checklist rules."
        />
      )}
      {!busy && error && (
        <StatePanel
          variant="error"
          title="Could not load requirements"
          message={error}
          action={<Button onClick={refresh}>Try again</Button>}
        />
      )}
      {!busy && !error && items.length === 0 && (
        <StatePanel
          variant="empty"
          title="No requirements configured"
          message="Add a rule when your agency needs one. Nothing is copied from ZRA automatically."
          action={
            canManage ? (
              <Button variant="primary" onClick={openCreate}>
                Add requirement
              </Button>
            ) : undefined
          }
        />
      )}

      {!busy && !error && items.length > 0 && (
        <>
          <table className="case-table" data-testid="requirement-table">
            <thead>
              <tr>
                <th scope="col">Requirement</th>
                <th scope="col">Applies to</th>
                <th scope="col">Rule</th>
                <th scope="col">Source</th>
                <th scope="col">Actions</th>
              </tr>
            </thead>
            <tbody>
              {items.map((item) => (
                <tr key={item.id} data-testid="requirement-row">
                  <td>
                    <strong>{item.label}</strong>
                    <span className="mini-case__action">{item.docType}</span>
                  </td>
                  <td>
                    {item.shipmentType}
                    {item.caseKind ? ` · ${item.caseKind}` : ' · all cases'}
                  </td>
                  <td>
                    {item.isMandatory ? 'Mandatory' : 'Optional'}
                    <span className="mini-case__action">Order {item.sortOrder}</span>
                  </td>
                  <td>
                    <span
                      className={`badge ${item.verificationStatus === 'VERIFIED' ? 'badge--ok' : 'badge--warn'}`}
                      data-testid="requirement-verification"
                    >
                      {item.verificationStatus === 'VERIFIED'
                        ? 'Verified with source'
                        : 'Needs verification'}
                    </span>
                    {item.sourceUrl && (
                      <a href={item.sourceUrl} target="_blank" rel="noopener noreferrer">
                        Source
                      </a>
                    )}
                  </td>
                  <td>
                    {canManage ? (
                      <>
                        <button className="link-button" onClick={() => openEdit(item)}>
                          Edit
                        </button>
                        {confirmingId === item.id ? (
                          <>
                            <button
                              className="link-button"
                              onClick={() => remove(item)}
                              disabled={saving}
                            >
                              Confirm remove
                            </button>
                            <button className="link-button" onClick={() => setConfirmingId(null)}>
                              Cancel
                            </button>
                          </>
                        ) : (
                          <button className="link-button" onClick={() => setConfirmingId(item.id)}>
                            Remove
                          </button>
                        )}
                      </>
                    ) : (
                      <span className="mini-case__action">Read only</span>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          <ul className="case-cards" data-testid="requirement-cards">
            {items.map((item) => (
              <li key={item.id} className="card card--fill" data-testid="requirement-card">
                <strong>{item.label}</strong>
                <span className="mini-case__action">{item.docType}</span>
                <p className="hint">
                  {item.shipmentType}
                  {item.caseKind ? ` · ${item.caseKind}` : ' · all cases'} ·{' '}
                  {item.isMandatory ? 'Mandatory' : 'Optional'}
                </p>
                <span
                  className={`badge ${item.verificationStatus === 'VERIFIED' ? 'badge--ok' : 'badge--warn'}`}
                >
                  {item.verificationStatus === 'VERIFIED'
                    ? 'Verified with source'
                    : 'Needs verification'}
                </span>
                {canManage && (
                  <div className="page-header__actions">
                    <button className="link-button" onClick={() => openEdit(item)}>
                      Edit
                    </button>
                    <button className="link-button" onClick={() => setConfirmingId(item.id)}>
                      Remove
                    </button>
                    {confirmingId === item.id && (
                      <>
                        <button
                          className="link-button"
                          onClick={() => remove(item)}
                          disabled={saving}
                        >
                          Confirm remove
                        </button>
                        <button className="link-button" onClick={() => setConfirmingId(null)}>
                          Cancel
                        </button>
                      </>
                    )}
                  </div>
                )}
              </li>
            ))}
          </ul>
        </>
      )}
    </section>
  );
}
