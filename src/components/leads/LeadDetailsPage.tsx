import { useCallback, useEffect, useState } from 'react';
import { Link, useLocation, useNavigate, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  CalendarClock,
  Mail,
  MessageCircle,
  Pencil,
  Phone,
  Trash2,
  UserRoundX,
} from 'lucide-react';
import { useCurrentUser } from '../../context/UserContext';
import { useDisplayCurrency } from '../../context/DisplayCurrencyContext';
import { formatCompactMoney, formatMoney } from '../../lib/currency';
import { formatNigerianPhone, normalizeNigerianPhone } from '../../lib/phones';
import { formatDate } from '../../lib/dates';
import { agentsService, eventsService, leadsService } from '../../services';
import type { Agent, Lead, LeadEvent } from '../../types';
import { Avatar, Badge, Button, Card, EmptyState, Input, Select, Skeleton, Toast } from '../ui';
import { BottomSheet } from '../ui/BottomSheet';
import { ConfirmDialog } from '../ui/ConfirmDialog';

const eventLabels: Record<LeadEvent['type'], string> = {
  lead_created: 'Lead created',
  lead_updated: 'Lead updated',
  lead_removed: 'Lead removed',
  assigned: 'Lead assigned',
  contacted: 'Contact made',
  interested: 'Marked interested',
  meeting_booked: 'Meeting booked',
  meeting_completed: 'Meeting completed',
  followup_scheduled: 'Follow-up scheduled',
  followup_completed: 'Follow-up completed',
  followup_outcome: 'Follow-up outcome',
  won: 'Sale recorded',
  lost: 'Marked lost',
};
export function LeadDetailsPage() {
  const { id = '' } = useParams();
  const navigate = useNavigate();
  const location = useLocation();
  const { user } = useCurrentUser();
  const { currency, snapshot } = useDisplayCurrency();
  const displayCurrency = snapshot ? currency : 'NGN';
  const [lead, setLead] = useState<Lead>();
  const [events, setEvents] = useState<LeadEvent[]>([]);
  const [agents, setAgents] = useState<Agent[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [note, setNote] = useState('');
  const [schedule, setSchedule] = useState(false);
  const [reassignOpen, setReassignOpen] = useState(false);
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [toast, setToast] = useState(
    () => (location.state as { toast?: string } | null)?.toast ?? '',
  );
  const load = useCallback(async () => {
    setError('');
    try {
      const [item, allEvents, people] = await Promise.all([
        leadsService.get(id, user),
        eventsService.list(),
        agentsService.list(),
      ]);
      if (!item) {
        setError('This lead is not available in your workspace.');
        setLead(undefined);
      } else {
        setLead(item);
        setEvents(
          allEvents.filter((event) => event.leadId === id).sort((a, b) => b.at.localeCompare(a.at)),
        );
      }
      setAgents(people);
    } catch {
      setError('Could not load this lead.');
    } finally {
      setLoading(false);
    }
  }, [id, user]);
  useEffect(() => {
    const timer = window.setTimeout(() => void load(), 0);
    window.addEventListener('leadflow:changed', load);
    return () => {
      window.clearTimeout(timer);
      window.removeEventListener('leadflow:changed', load);
    };
  }, [load]);
  const saveNote = async () => {
    if (!lead || !note.trim()) return;
    const updated = await leadsService.update(
      lead.id,
      {
        notes: `${lead.notes ? `${lead.notes}\n` : ''}${formatDate(new Date())}: ${note.trim()}`,
      },
      user,
    );
    if (updated) {
      setNote('');
      setToast('Note added');
      await load();
    }
  };
  const setFollowUp = async (days: number) => {
    if (!lead) return;
    const date = new Date();
    date.setDate(date.getDate() + days);
    await leadsService.rescheduleFollowUp(lead.id, date.toISOString(), user);
    setSchedule(false);
    setToast('Follow-up scheduled');
    await load();
  };
  const remove = async () => {
    await leadsService.remove(id, user);
    navigate('/leads', { replace: true });
  };
  if (loading)
    return (
      <div className="page">
        <Skeleton height={300} />
      </div>
    );
  if (error || !lead)
    return (
      <div className="page">
        <EmptyState
          icon={<UserRoundX size={24} />}
          title="Lead unavailable"
          description={error || 'This record cannot be found.'}
        />
        <Button onClick={() => navigate('/leads')}>Back to leads</Button>
      </div>
    );
  const agent = agents.find((item) => item.id === lead.agentId);
  const closed = lead.status === 'Won' || lead.status === 'Lost';
  const phone = normalizeNigerianPhone(lead.phone) ?? lead.phone;
  const followState = closed
    ? 'Closed'
    : !lead.nextFollowUpDate
      ? 'Unscheduled'
      : new Date(lead.nextFollowUpDate).toDateString() === new Date().toDateString()
        ? 'Due today'
        : new Date(lead.nextFollowUpDate) < new Date()
          ? 'Overdue'
          : 'Upcoming';
  return (
    <div className="page lead-details-page">
      <Link className="back-link" to="/leads">
        <ArrowLeft size={16} /> All leads
      </Link>
      <header className="details-heading">
        <div>
          <p className="eyebrow">LEAD DETAILS</p>
          <h1>{lead.name}</h1>
          <div className="details-labels">
            <Badge>{lead.status}</Badge>
            <span className="agent-cell">
              <Avatar name={agent?.name ?? 'Agent'} size="sm" />
              {agent?.role === 'owner' ? `${agent.name} (Owner)` : (agent?.name ?? 'Unassigned')}
            </span>
          </div>
        </div>
        <div className="details-header-actions">
          <Link className="button button-secondary" to={`/leads/${id}/edit`}>
            <Pencil size={16} /> Edit
          </Link>
          {!closed && (
            <Link className="button button-secondary" to={`/leads/${id}/edit`}>
              Change status
            </Link>
          )}
          {user.role === 'owner' && (
            <Button variant="secondary" onClick={() => setReassignOpen(true)}>
              Reassign
            </Button>
          )}
          <Button
            variant="secondary"
            className="danger-outline"
            onClick={() => setDeleteOpen(true)}
          >
            <Trash2 size={16} /> Delete
          </Button>
        </div>
      </header>
      <div className="quick-actions">
        <a className="button" href={`tel:${phone}`}>
          <Phone size={17} /> Call
        </a>
        <a
          className="button button-secondary"
          target="_blank"
          rel="noreferrer"
          href={`https://wa.me/${phone.replace(/\D/g, '')}`}
        >
          <MessageCircle size={17} /> WhatsApp
        </a>
        {lead.email && (
          <a className="button button-secondary" href={`mailto:${lead.email}`}>
            <Mail size={17} /> Email
          </a>
        )}
        {!closed && (
          <Button variant="secondary" onClick={() => setSchedule(true)}>
            <CalendarClock size={17} /> Schedule follow-up
          </Button>
        )}
      </div>
      <div className="details-grid">
        <Card>
          <h2>Contact</h2>
          <dl>
            <dt>Phone</dt>
            <dd>
              <a href={`tel:${phone}`}>{formatNigerianPhone(lead.phone)}</a>
            </dd>
            {lead.email && (
              <>
                <dt>Email</dt>
                <dd>
                  <a href={`mailto:${lead.email}`}>{lead.email}</a>
                </dd>
              </>
            )}
          </dl>
        </Card>
        <Card>
          <h2>Enquiry</h2>
          <dl>
            <dt>Source</dt>
            <dd>{lead.source}</dd>
            <dt>Property</dt>
            <dd>{lead.property ?? 'Not specified'}</dd>
            <dt>Budget</dt>
            <dd>{lead.budget ? formatMoney(lead.budget, 'NGN') : 'Not specified'}</dd>
          </dl>
        </Card>
        <Card>
          <h2>Dates</h2>
          <dl>
            <dt>Received</dt>
            <dd>{formatDate(lead.dateReceived)}</dd>
            <dt>Last contact</dt>
            <dd>{lead.lastContactDate ? formatDate(lead.lastContactDate) : 'Not recorded'}</dd>
            <dt>Next follow-up</dt>
            <dd>
              <Badge className={`follow-${followState.toLowerCase().replace(' ', '-')}`}>
                {closed || !lead.nextFollowUpDate
                  ? followState
                  : `${followState} · ${formatDate(lead.nextFollowUpDate)}`}
              </Badge>
            </dd>
          </dl>
        </Card>
      </div>
      {closed && (
        <Card className="outcome-card">
          <h2>{lead.status === 'Won' ? 'Sale outcome' : 'Closed lead'}</h2>
          {lead.status === 'Won' ? (
            <div className="money-stack">
              {lead.saleValue ? (
                <>
                  <strong>{formatMoney(lead.saleValue, displayCurrency, snapshot?.rates)}</strong>
                  <small>
                    {formatCompactMoney(lead.saleValue, displayCurrency, snapshot?.rates)}
                  </small>
                </>
              ) : (
                <p>Sale value not recorded</p>
              )}
              {lead.closedAt && <small>Closed {formatDate(lead.closedAt)}</small>}
            </div>
          ) : (
            <p>{lead.lostReason ?? 'No loss reason recorded'}</p>
          )}
          <p className="muted">Closed leads have no follow-up reminders.</p>
        </Card>
      )}
      <Card className="notes-card">
        <h2>Notes</h2>
        <p className="lead-notes">{lead.notes || 'No notes added yet.'}</p>
        <div className="note-entry">
          <Input
            id="new-note"
            name="note"
            label="Add a dated note"
            value={note}
            onChange={(e) => setNote(e.target.value)}
          />
          <Button onClick={() => void saveNote()} disabled={!note.trim()}>
            Add note
          </Button>
        </div>
      </Card>
      <Card className="timeline-card">
        <h2>Activity</h2>
        {events.length ? (
          <ol className="activity-timeline">
            {events.map((event) => (
              <li key={event.id}>
                <span className="activity-dot" />
                <div>
                  <b>{eventLabels[event.type]}</b>
                  {typeof event.meta?.outcome === 'string' && <p>{event.meta.outcome}</p>}
                  {typeof event.meta?.note === 'string' && <p>{event.meta.note}</p>}
                  <small>
                    {formatDate(event.at)}{' '}
                    {new Date(event.at).toLocaleTimeString('en-NG', {
                      hour: '2-digit',
                      minute: '2-digit',
                    })}{' '}
                    · {agents.find((a) => a.id === event.agentId)?.name ?? 'Agent'}
                  </small>
                </div>
              </li>
            ))}
          </ol>
        ) : (
          <p className="muted">No activity recorded.</p>
        )}
      </Card>
      {reassignOpen && user.role === 'owner' && (
        <BottomSheet title="Reassign lead" onClose={() => setReassignOpen(false)}>
          <Select
            id="reassign-lead"
            name="agentId"
            label="Handled by"
            value={lead.agentId}
            onChange={(event) =>
              void leadsService.update(lead.id, { agentId: event.target.value }, user).then(() => {
                setReassignOpen(false);
                void load();
                setToast('Lead reassigned');
              })
            }
          >
            <option value={user.id}>Me (Owner)</option>
            {agents
              .filter((person) => person.role === 'agent')
              .map((person) => (
                <option value={person.id} key={person.id}>
                  {person.name}
                </option>
              ))}
          </Select>
        </BottomSheet>
      )}
      {schedule && (
        <BottomSheet title="Schedule follow-up" onClose={() => setSchedule(false)}>
          <p className="muted">Choose a quick date.</p>
          <div className="preset-buttons">
            {[
              ['Tomorrow', 1],
              ['In 3 days', 3],
              ['Next week', 7],
            ].map(([label, days]) => (
              <Button
                variant="secondary"
                key={label}
                onClick={() => void setFollowUp(Number(days))}
              >
                {label}
              </Button>
            ))}
          </div>
          <Input
            id="custom-detail-date"
            name="date"
            label="Custom date"
            type="date"
            min={new Date().toISOString().slice(0, 10)}
            onChange={(e) => {
              if (e.target.value) {
                const date = new Date(`${e.target.value}T12:00:00`);
                void leadsService.rescheduleFollowUp(lead.id, date.toISOString(), user).then(() => {
                  setSchedule(false);
                  setToast('Follow-up scheduled');
                });
              }
            }}
          />
        </BottomSheet>
      )}
      {deleteOpen && (
        <ConfirmDialog
          destructive
          onClose={() => setDeleteOpen(false)}
          onConfirm={() => void remove()}
        />
      )}
      {toast && <Toast message={toast} onClose={() => setToast('')} />}
    </div>
  );
}
