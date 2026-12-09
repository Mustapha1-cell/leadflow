import { useEffect, useState } from 'react';
import { Link, useLocation, useNavigate, useParams } from 'react-router-dom';
import { AlertTriangle, ArrowLeft, Save, UserRound, UserRoundX } from 'lucide-react';
import { useCurrentUser } from '../../context/UserContext';
import { normalizeNigerianPhone } from '../../lib/phones';
import { findLeadDuplicates, type DuplicateMatch } from '../../lib/leadDuplicates';
import { leadsService } from '../../services';
import type { Lead, LeadSource, LeadStatus } from '../../types';
import {
  Button,
  Card,
  ConfirmDialog,
  EmptyState,
  Input,
  MoneyInput,
  Select,
  Skeleton,
  Textarea,
  Toast,
} from '../ui';
import { BottomSheet } from '../ui/BottomSheet';

const sources: LeadSource[] = [
  'WhatsApp',
  'Instagram',
  'Phone call',
  'Referral',
  'Website',
  'Walk-in',
];
const statuses: LeadStatus[] = ['New', 'Interested', 'Meeting Booked', 'Won', 'Lost'];
const todayIso = () => new Date().toISOString();

export function LeadFormPage() {
  const { id } = useParams();
  const edit = Boolean(id);
  const location = useLocation();
  const navigate = useNavigate();
  const { user, agents } = useCurrentUser();
  const [loading, setLoading] = useState(edit);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [values, setValues] = useState<Partial<Lead>>({
    name: '',
    phone: '',
    email: '',
    source: undefined,
    property: '',
    budget: undefined,
    status: 'New',
    dateReceived: todayIso(),
    nextFollowUpDate: '',
    notes: '',
    agentId: user.id,
  });
  const [statusSheet, setStatusSheet] = useState<LeadStatus | undefined>(() => {
    const outcome = new URLSearchParams(location.search).get('outcome');
    return outcome === 'Won' || outcome === 'Lost' ? outcome : undefined;
  });
  const [saleValue, setSaleValue] = useState<number | undefined>();
  const [closedAt, setClosedAt] = useState(new Date().toISOString().slice(0, 10));
  const [lostReason, setLostReason] = useState('Budget mismatch');
  const [lostNote, setLostNote] = useState('');
  const [outcomeError, setOutcomeError] = useState('');
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [toast, setToast] = useState('');
  const [duplicates, setDuplicates] = useState<DuplicateMatch[]>([]);
  const [duplicateToConfirm, setDuplicateToConfirm] = useState<Lead>();
  const [assignToAgent, setAssignToAgent] = useState(false);
  const [discardConfirm, setDiscardConfirm] = useState(false);
  const [dirty, setDirty] = useState(false);
  useEffect(() => {
    if (!id) return;
    let active = true;
    void leadsService
      .get(id, user)
      .then((lead) => {
        if (!active) return;
        if (lead) {
          setValues(lead);
        } else setError('This lead is not available in your workspace.');
        setLoading(false);
      })
      .catch(() => {
        if (active) {
          setError('Could not load this lead.');
          setLoading(false);
        }
      });
    return () => {
      active = false;
    };
  }, [id, user]);
  useEffect(() => {
    const warn = (event: BeforeUnloadEvent) => {
      if (!dirty) return;
      event.preventDefault();
      event.returnValue = '';
    };
    window.addEventListener('beforeunload', warn);
    return () => window.removeEventListener('beforeunload', warn);
  }, [dirty]);
  useEffect(() => {
    let active = true;
    const timer = window.setTimeout(() => {
      if (!values.name?.trim() && !values.phone?.trim()) {
        setDuplicates([]);
        return;
      }
      void leadsService
        .list(user)
        .then((items) => {
          if (active)
            setDuplicates(findLeadDuplicates(items, values.name ?? '', values.phone ?? '', id));
        })
        .catch(() => {
          if (active) setDuplicates([]);
        });
    }, 300);
    return () => {
      active = false;
      window.clearTimeout(timer);
    };
  }, [values.name, values.phone, user, id]);
  const set = (key: keyof Lead, value: unknown) => {
    setDirty(true);
    setValues((current) => ({ ...current, [key]: value }));
  };
  const pickStatus = (next: LeadStatus) => {
    if (next === 'Won' || next === 'Lost') {
      setDirty(true);
      setStatusSheet(next);
      return;
    }
    setDirty(true);
    set('status', next);
    set('saleValue', undefined);
    set('closedAt', undefined);
    set('lostReason', undefined);
    setStatusSheet(undefined);
  };
  const confirmStatus = () => {
    if (statusSheet === 'Won') {
      if (!saleValue || saleValue <= 0 || !closedAt) {
        setOutcomeError('Enter a positive sale value and closing date.');
        return;
      }
      setDirty(true);
      setValues((v) => ({
        ...v,
        status: 'Won',
        saleValue,
        closedAt: new Date(`${closedAt}T12:00:00`).toISOString(),
        lostReason: undefined,
        nextFollowUpDate: undefined,
      }));
    } else if (statusSheet === 'Lost') {
      setDirty(true);
      setValues((v) => ({
        ...v,
        status: 'Lost',
        lostReason: lostNote ? `${lostReason}: ${lostNote}` : lostReason,
        saleValue: undefined,
        nextFollowUpDate: undefined,
        closedAt: todayIso(),
      }));
    }
    setStatusSheet(undefined);
  };
  const saveLead = async () => {
    const normalizedPhone = normalizeNigerianPhone(values.phone ?? '');
    if (!normalizedPhone) return;
    setSaving(true);
    const payload = {
      ...values,
      phone: normalizedPhone,
      dateReceived: values.dateReceived || todayIso(),
      agentId: user.role === 'agent' ? user.id : (values.agentId ?? user.id),
    } as Lead;
    try {
      const result =
        edit && id
          ? await leadsService.update(id, payload, user)
          : await leadsService.create(payload, user);
      if (!result) throw new Error('Lead unavailable');
      setDirty(false);
      setToast(edit ? 'Lead updated' : 'Lead added');
      navigate(`/leads/${result.id}`, {
        replace: true,
        state: { toast: edit ? 'Lead updated' : 'Lead added' },
      });
    } catch {
      setErrors({ submit: 'Could not save this lead. Try again.' });
    } finally {
      setSaving(false);
    }
  };
  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    const nextErrors: Record<string, string> = {};
    if (!values.name?.trim()) nextErrors.name = 'Enter the prospect’s name.';
    const normalizedPhone = normalizeNigerianPhone(values.phone ?? '');
    if (!normalizedPhone) nextErrors.phone = 'Enter a valid Nigerian phone number.';
    if (values.email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(values.email))
      nextErrors.email = 'Enter a valid email address.';
    if (!values.source) nextErrors.source = 'Choose a lead source.';
    if (values.status === 'Won' && (!values.saleValue || !values.closedAt))
      nextErrors.status = 'Won leads need a sale value and closing date.';
    if (values.status === 'Lost' && !values.lostReason) nextErrors.status = 'Choose a loss reason.';
    setErrors(nextErrors);
    if (Object.keys(nextErrors).length) return;
    let items: Lead[];
    try {
      items = await leadsService.list(user);
    } catch {
      setErrors({ submit: 'Could not check for possible duplicate leads. Try again.' });
      return;
    }
    const currentDuplicates = findLeadDuplicates(items, values.name ?? '', values.phone ?? '', id);
    setDuplicates(currentDuplicates);
    const phoneDuplicate = currentDuplicates.find((match) => match.reason === 'phone');
    if (phoneDuplicate) {
      setDuplicateToConfirm(phoneDuplicate.lead);
      return;
    }
    await saveLead();
  };
  const phoneDuplicate = duplicates.some((match) => match.reason === 'phone');
  if (loading)
    return (
      <div className="page">
        <Skeleton height={340} />
      </div>
    );
  if (error)
    return (
      <div className="page">
        <EmptyState icon={<UserRoundX size={24} />} title="Lead unavailable" description={error} />
        <Button onClick={() => navigate('/leads')}>Back to leads</Button>
      </div>
    );
  return (
    <div className="page lead-form-page">
      <Link
        className="back-link"
        to={edit ? `/leads/${id}` : '/leads'}
        onClick={(event) => {
          if (dirty) {
            event.preventDefault();
            setDiscardConfirm(true);
          }
        }}
      >
        <ArrowLeft size={16} /> {edit ? 'Lead details' : 'All leads'}
      </Link>
      <header className="page-heading">
        <div>
          <p className="eyebrow">{edit ? 'UPDATE RECORD' : 'NEW PROSPECT'}</p>
          <h1>{edit ? 'Edit lead' : 'Add lead'}</h1>
          <p className="muted">Only name, phone and source are required.</p>
        </div>
      </header>
      <form noValidate onSubmit={submit}>
        <Card className="form-section">
          <h2>Contact</h2>
          <div className="form-grid">
            <Input
              id="lead-name"
              name="name"
              label="Full name *"
              autoComplete="name"
              value={values.name ?? ''}
              error={errors.name}
              onChange={(e) => set('name', e.target.value)}
            />
            <div className={`phone-field-group ${phoneDuplicate ? 'has-phone-duplicate' : ''}`}>
              <Input
                id="lead-phone"
                name="phone"
                label="Phone *"
                autoComplete="tel"
                value={values.phone ?? ''}
                error={errors.phone}
                helperText="Nigerian formats with +234 or 0 are accepted."
                onChange={(e) => set('phone', e.target.value)}
              />
              {duplicates.length > 0 && (
                <div
                  className={`duplicate-warning ${phoneDuplicate ? 'is-phone-match' : 'is-name-match'}`}
                  role="status"
                  aria-live="polite"
                >
                  {phoneDuplicate ? (
                    <AlertTriangle size={17} aria-hidden="true" />
                  ) : (
                    <UserRound size={17} aria-hidden="true" />
                  )}
                  <div className="duplicate-warning-content">
                    <strong>
                      {phoneDuplicate
                        ? 'A lead with this phone already exists.'
                        : 'A similar lead name exists. Check that this is a different person.'}
                    </strong>
                    {duplicates.map(({ lead, reason }) => {
                      const handler = agents.find((agent) => agent.id === lead.agentId)?.name;
                      return (
                        <div className="duplicate-lead" key={lead.id}>
                          <span>
                            {lead.name} · {lead.property || 'Property not specified'} ·{' '}
                            {lead.status} · {handler || 'Owner'}
                          </span>
                          <Link to={`/leads/${lead.id}`} state={{ from: location.pathname }}>
                            View lead
                          </Link>
                          {reason === 'phone' && <span className="sr-only">Phone match</span>}
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>
            <Input
              id="lead-email"
              name="email"
              label="Email"
              type="email"
              autoComplete="email"
              value={values.email ?? ''}
              error={errors.email}
              onChange={(e) => set('email', e.target.value)}
            />
          </div>
        </Card>
        <Card className="form-section">
          <h2>Enquiry</h2>
          <div className="form-grid">
            <Select
              id="lead-source"
              name="source"
              label="Source *"
              value={values.source ?? ''}
              error={errors.source}
              onChange={(e) => set('source', e.target.value)}
            >
              <option value="">Choose a source</option>
              {sources.map((s) => (
                <option key={s}>{s}</option>
              ))}
            </Select>
            <Input
              id="lead-property"
              name="property"
              label="Property of interest"
              value={values.property ?? ''}
              onChange={(e) => set('property', e.target.value)}
            />
            <MoneyInput
              id="lead-budget"
              name="budget"
              label="Budget (₦)"
              value={values.budget}
              onValueChange={(value) => set('budget', value)}
            />
          </div>
        </Card>
        <Card className="form-section">
          <h2>Status &amp; follow-up</h2>
          <div className="form-grid">
            <Select
              id="lead-status"
              name="status"
              label="Status"
              value={values.status}
              error={errors.status}
              onChange={(e) => pickStatus(e.target.value as LeadStatus)}
            >
              {statuses.map((s) => (
                <option key={s}>{s}</option>
              ))}
            </Select>
            <Input
              id="lead-followup"
              name="nextFollowUpDate"
              label="Next follow-up"
              type="date"
              value={values.nextFollowUpDate?.slice(0, 10) ?? ''}
              onChange={(e) =>
                set(
                  'nextFollowUpDate',
                  e.target.value ? new Date(`${e.target.value}T12:00:00`).toISOString() : undefined,
                )
              }
            />
            <div className="preset-buttons">
              <span>Quick schedule</span>
              {[
                ['Tomorrow', 1],
                ['In 3 days', 3],
                ['Next week', 7],
              ].map(([label, days]) => (
                <Button
                  key={label}
                  type="button"
                  variant="secondary"
                  onClick={() => {
                    const d = new Date();
                    d.setDate(d.getDate() + Number(days));
                    set('nextFollowUpDate', d.toISOString());
                  }}
                >
                  {label}
                </Button>
              ))}
            </div>
            {user.role === 'owner' && assignToAgent && (
              <Select
                id="lead-agent"
                name="agentId"
                label="Handled by"
                value={values.agentId ?? user.id}
                onChange={(e) => set('agentId', e.target.value)}
              >
                <option value={user.id}>Me (Owner)</option>
                {agents
                  .filter((a) => a.role === 'agent')
                  .map((a) => (
                    <option value={a.id} key={a.id}>
                      {a.name}
                    </option>
                  ))}
              </Select>
            )}
          </div>
          {user.role === 'owner' && (
            <p className="muted handler-default">
              {values.agentId === user.id
                ? 'Handled by you'
                : `Handled by ${agents.find((agent) => agent.id === values.agentId)?.name ?? user.name}`}{' '}
              ·{' '}
              <button
                type="button"
                className="text-button"
                onClick={() => setAssignToAgent((open) => !open)}
              >
                {assignToAgent ? 'Hide agent assignment' : 'Assign to an agent (optional)'}
              </button>
            </p>
          )}
        </Card>
        <Card className="form-section">
          <h2>Notes</h2>
          <Textarea
            id="lead-notes"
            name="notes"
            label="Notes"
            value={values.notes ?? ''}
            onChange={(e) => set('notes', e.target.value)}
            rows={4}
          />
        </Card>
        {errors.submit && (
          <p className="form-error" role="alert">
            {errors.submit}
          </p>
        )}
        <div className="form-actions">
          <Button
            type="button"
            variant="ghost"
            onClick={() => {
              if (dirty) {
                setDiscardConfirm(true);
                return;
              }
              navigate(-1);
            }}
          >
            Cancel
          </Button>
          <Button type="submit" disabled={saving}>
            <Save size={16} /> {saving ? 'Saving…' : edit ? 'Save changes' : 'Add lead'}
          </Button>
        </div>
      </form>
      {statusSheet && (
        <BottomSheet
          title={statusSheet === 'Won' ? 'Record sale' : 'Close as lost'}
          onClose={() => setStatusSheet(undefined)}
        >
          {statusSheet === 'Won' ? (
            <div className="form-grid">
              <MoneyInput
                id="sale-value"
                name="saleValue"
                label="Sale value (₦) *"
                value={saleValue}
                error={outcomeError && (!saleValue || saleValue <= 0) ? outcomeError : undefined}
                onValueChange={setSaleValue}
              />
              <Input
                id="closed-date"
                name="closedAt"
                label="Closing date *"
                type="date"
                value={closedAt}
                error={outcomeError && !closedAt ? outcomeError : undefined}
                onChange={(e) => setClosedAt(e.target.value)}
              />
            </div>
          ) : (
            <div className="form-grid">
              <Select
                id="lost-reason"
                name="lostReason"
                label="Reason *"
                value={lostReason}
                onChange={(e) => setLostReason(e.target.value)}
              >
                {[
                  'Budget mismatch',
                  'Chose another property',
                  'Unreachable',
                  'Timeline postponed',
                  'Other',
                ].map((r) => (
                  <option key={r}>{r}</option>
                ))}
              </Select>
              <Input
                id="lost-note"
                name="lostNote"
                label="Optional note"
                value={lostNote}
                onChange={(e) => setLostNote(e.target.value)}
              />
            </div>
          )}
          {outcomeError && (
            <p className="form-error" role="alert">
              {outcomeError}
            </p>
          )}
          <div className="form-actions">
            <Button variant="ghost" onClick={() => setStatusSheet(undefined)}>
              Cancel
            </Button>
            <Button onClick={confirmStatus}>Save outcome</Button>
          </div>
        </BottomSheet>
      )}
      {duplicateToConfirm && (
        <ConfirmDialog
          title="Possible duplicate lead"
          message="A lead with this phone already exists."
          secondaryLabel="Open existing lead"
          confirmLabel="Save anyway"
          onClose={() => setDuplicateToConfirm(undefined)}
          onSecondary={() => navigate(`/leads/${duplicateToConfirm.id}`)}
          onConfirm={() => {
            setDuplicateToConfirm(undefined);
            void saveLead();
          }}
        />
      )}
      {discardConfirm && (
        <ConfirmDialog
          title="Discard unsaved changes?"
          message="Your changes have not been saved."
          confirmLabel="Discard changes"
          destructive
          onClose={() => setDiscardConfirm(false)}
          onConfirm={() => navigate(edit && id ? `/leads/${id}` : '/leads')}
        />
      )}
      {toast && <Toast message={toast} onClose={() => setToast('')} />}
    </div>
  );
}
