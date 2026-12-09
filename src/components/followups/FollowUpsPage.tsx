import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  CalendarClock,
  CheckCircle2,
  Clock3,
  Mail,
  MessageCircle,
  Phone,
  RotateCw,
} from 'lucide-react';
import { useCurrentUser } from '../../context/UserContext';
import { Link, useSearchParams } from 'react-router-dom';
import { formatDate } from '../../lib/dates';
import { normalizeNigerianPhone, formatNigerianPhone } from '../../lib/phones';
import {
  followUpState,
  selectFollowUps,
  upcomingBucket,
  type FollowUpGroup,
} from '../../lib/selectors';
import { agentsService, leadsService } from '../../services';
import type { FollowUpOutcomeInput, FollowUpOutcomeMutation } from '../../services/leadsService';
import type { Agent, Lead } from '../../types';
import { Avatar, Badge, Button, Card, EmptyState, Input, Select, Skeleton, Toast } from '../ui';
import { BottomSheet } from '../ui/BottomSheet';
import { FollowUpOutcomeSheet } from './FollowUpOutcomeSheet';

type Snapshot = { leads: Lead[]; agents: Agent[] };
type GroupCounts = Record<FollowUpGroup, number>;
const EMPTY_LEADS: Lead[] = [];

const groupOptions: { id: FollowUpGroup; label: string; color: string }[] = [
  { id: 'due-today', label: 'Due today', color: 'due' },
  { id: 'overdue', label: 'Overdue', color: 'overdue' },
  { id: 'upcoming', label: 'Upcoming', color: 'upcoming' },
  { id: 'unscheduled', label: 'Unscheduled', color: 'unscheduled' },
];
const today = () => new Date().toISOString().slice(0, 10);

function getScheduledDate(days: number) {
  const date = new Date();
  date.setDate(date.getDate() + days);
  return date.toISOString();
}

function getNoteSnippet(note?: string) {
  if (!note?.trim()) return undefined;
  return note
    .split('\n')
    .map((line) => line.trim())
    .filter(Boolean)
    .at(-1);
}

function overdueDays(dateValue: string) {
  const todayDate = new Date();
  const dueDate = new Date(dateValue);
  todayDate.setHours(0, 0, 0, 0);
  dueDate.setHours(0, 0, 0, 0);
  return Math.max(1, Math.round((todayDate.getTime() - dueDate.getTime()) / 86_400_000));
}

function LeadFollowUpCard({
  lead,
  group,
  onLogOutcome,
  onSchedule,
}: {
  lead: Lead;
  group: FollowUpGroup;
  onLogOutcome: (lead: Lead) => void;
  onSchedule: (lead: Lead) => void;
}) {
  const phone = normalizeNigerianPhone(lead.phone) ?? lead.phone;
  const note = getNoteSnippet(lead.notes);
  const daysOverdue = lead.nextFollowUpDate ? overdueDays(lead.nextFollowUpDate) : 0;

  return (
    <Card className="followup-item" data-lead-id={lead.id}>
      <div className="followup-item-main">
        <div className="followup-person">
          <Avatar name={lead.name} />
          <div className="followup-person-copy">
            <h3>{lead.name}</h3>
            <p>{lead.property || 'Property not specified'}</p>
          </div>
          <Badge>{lead.status}</Badge>
        </div>
        <div className="followup-facts">
          <a href={`tel:${phone}`}>
            <Phone size={15} aria-hidden="true" /> {formatNigerianPhone(lead.phone)}
          </a>
          <span>
            <Clock3 size={15} aria-hidden="true" />
            Last contact ·{' '}
            {lead.lastContactDate ? formatDate(lead.lastContactDate) : 'Not recorded'}
          </span>
        </div>
        {group === 'overdue' && <p className="followup-overdue-copy">{daysOverdue} days overdue</p>}
        {note && <p className="followup-note">{note}</p>}
      </div>
      <div className="followup-actions" aria-label={`Actions for ${lead.name}`}>
        <a className="button secondary" href={`tel:${phone}`} aria-label={`Call ${lead.name}`}>
          <Phone size={15} /> Call
        </a>
        <a
          className="button secondary"
          href={`https://wa.me/${phone.replace(/\D/g, '')}`}
          target="_blank"
          rel="noreferrer"
          aria-label={`WhatsApp ${lead.name}`}
        >
          <MessageCircle size={15} /> WhatsApp
        </a>
        <Button variant="secondary" onClick={() => onLogOutcome(lead)}>
          <CheckCircle2 size={15} /> Log outcome
        </Button>
        <Button variant="ghost" onClick={() => onSchedule(lead)}>
          <CalendarClock size={15} /> {group === 'unscheduled' ? 'Schedule' : 'Reschedule'}
        </Button>
      </div>
    </Card>
  );
}

export function FollowUpsPage() {
  const { user } = useCurrentUser();
  const [searchParams, setSearchParams] = useSearchParams();
  const [snapshot, setSnapshot] = useState<Snapshot>();
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [selectedGroup, setSelectedGroup] = useState<FollowUpGroup>();
  const [agentFilter, setAgentFilter] = useState('all');
  const [filterSheetOpen, setFilterSheetOpen] = useState(false);
  const [outcomeLead, setOutcomeLead] = useState<Lead>();
  const [scheduleLead, setScheduleLead] = useState<Lead>();
  const [customScheduleDate, setCustomScheduleDate] = useState('');
  const [toastMessage, setToastMessage] = useState('');
  const [undoMutation, setUndoMutation] = useState<FollowUpOutcomeMutation>();
  const undoTimer = useRef<number | undefined>(undefined);
  const toastTimer = useRef<number | undefined>(undefined);

  const load = useCallback(
    async (showLoading = true) => {
      if (showLoading) setLoading(true);
      setError('');
      try {
        const [leads, agents] = await Promise.all([leadsService.list(user), agentsService.list()]);
        setSnapshot({ leads, agents });
      } catch {
        setError('We could not load your follow-ups. Try again.');
      } finally {
        setLoading(false);
      }
    },
    [user],
  );

  useEffect(() => {
    const timer = window.setTimeout(() => void load(), 0);
    const handleChange = () => void load(false);
    window.addEventListener('leadflow:changed', handleChange);
    return () => {
      window.clearTimeout(timer);
      window.removeEventListener('leadflow:changed', handleChange);
      if (undoTimer.current) window.clearTimeout(undoTimer.current);
      if (toastTimer.current) window.clearTimeout(toastTimer.current);
    };
  }, [load]);

  const leads = snapshot?.leads ?? EMPTY_LEADS;
  const agents = snapshot?.agents ?? [];
  const scopedLeads = useMemo(
    () =>
      user.role !== 'owner' || agentFilter === 'all'
        ? leads
        : leads.filter((lead) => lead.agentId === agentFilter),
    [agentFilter, leads, user.role],
  );
  const counts = useMemo(
    () =>
      scopedLeads.reduce<GroupCounts>(
        (result, lead) => {
          const state = followUpState(lead);
          if (state !== 'closed') result[state] += 1;
          return result;
        },
        { 'due-today': 0, overdue: 0, upcoming: 0, unscheduled: 0 },
      ),
    [scopedLeads],
  );
  const requestedGroup = searchParams.get('group');
  const queryGroup =
    requestedGroup && ['due-today', 'overdue', 'upcoming', 'unscheduled'].includes(requestedGroup)
      ? (requestedGroup as FollowUpGroup)
      : undefined;
  const activeGroup = queryGroup ?? selectedGroup ?? (counts.overdue > 0 ? 'overdue' : 'due-today');
  const chooseGroup = (group: FollowUpGroup) => {
    setSelectedGroup(group);
    if (searchParams.has('group')) setSearchParams({}, { replace: true });
  };
  const visibleLeads = useMemo(
    () => selectFollowUps(scopedLeads, activeGroup),
    [activeGroup, scopedLeads],
  );

  const showToast = (message: string, mutation?: FollowUpOutcomeMutation) => {
    if (undoTimer.current) window.clearTimeout(undoTimer.current);
    if (toastTimer.current) window.clearTimeout(toastTimer.current);
    setToastMessage(message);
    setUndoMutation(mutation);
    toastTimer.current = window.setTimeout(
      () => {
        setToastMessage('');
        setUndoMutation(undefined);
      },
      mutation ? 10_000 : 4_000,
    );
    if (mutation) {
      undoTimer.current = window.setTimeout(() => setUndoMutation(undefined), 10_000);
    }
  };

  const saveOutcome = async (input: FollowUpOutcomeInput) => {
    if (!outcomeLead) return false;
    const mutation = await leadsService.logFollowUpOutcome(outcomeLead.id, input, user);
    if (!mutation) return false;
    setOutcomeLead(undefined);
    setUndoMutation(mutation);
    showToast('Outcome saved · Undo available for 10 seconds', mutation);
    await load(false);
    return true;
  };

  const undoOutcome = async () => {
    if (!undoMutation) return;
    const restored = await leadsService.undoFollowUpOutcome(
      undoMutation.lead.id,
      undoMutation.previousLead,
      undoMutation.createdEventIds,
      user,
    );
    if (!restored) return;
    if (undoTimer.current) window.clearTimeout(undoTimer.current);
    if (toastTimer.current) window.clearTimeout(toastTimer.current);
    setUndoMutation(undefined);
    setToastMessage('Outcome undone');
    toastTimer.current = window.setTimeout(() => setToastMessage(''), 3_000);
    await load(false);
  };

  const scheduleLeadForDate = async (date: string) => {
    if (!scheduleLead) return;
    const nextFollowUpDate = date.length === 10 ? new Date(`${date}T12:00:00`).toISOString() : date;
    const updated = await leadsService.rescheduleFollowUp(scheduleLead.id, nextFollowUpDate, user);
    if (!updated) return;
    setScheduleLead(undefined);
    setCustomScheduleDate('');
    showToast(`${scheduleLead.name} scheduled for ${formatDate(nextFollowUpDate)}`);
    await load(false);
  };

  if (loading)
    return (
      <div className="page followups-page" aria-label="Loading follow-ups">
        <Skeleton height={88} />
        <Skeleton height={58} />
        {Array.from({ length: 4 }, (_, index) => (
          <Skeleton key={index} height={170} />
        ))}
      </div>
    );

  if (error)
    return (
      <div className="page followups-page">
        <EmptyState
          icon={<RotateCw size={24} />}
          title="Follow-ups unavailable"
          description={error}
        />
        <Button onClick={() => void load()}>Retry</Button>
      </div>
    );

  if (!snapshot) return null;

  const byUpcomingGroup =
    activeGroup === 'upcoming'
      ? (['Tomorrow', 'This week', 'Later'] as const).map((label) => ({
          label,
          leads: visibleLeads.filter(
            (lead) => lead.nextFollowUpDate && upcomingBucket(lead.nextFollowUpDate) === label,
          ),
        }))
      : [{ label: '', leads: visibleLeads }];

  return (
    <div className="page followups-page">
      <header className="page-heading followups-heading">
        <div>
          <p className="eyebrow">DAILY WORKFLOW</p>
          <h1>Follow-ups</h1>
          <p className="muted">Keep every active conversation moving.</p>
        </div>
        <Link className="button secondary" to="/email-previews">
          Email previews
        </Link>
        {user.role === 'owner' && (
          <div className="followup-agent-filter desktop-agent-filter">
            <Select
              id="followup-agent"
              name="agentId"
              label="Handled by"
              value={agentFilter}
              onChange={(event) => setAgentFilter(event.target.value)}
            >
              <option value="all">All</option>
              <option value={user.id}>Owner (direct)</option>
              {agents
                .filter((agent) => agent.role === 'agent')
                .map((agent) => (
                  <option value={agent.id} key={agent.id}>
                    {agent.name}
                  </option>
                ))}
            </Select>
          </div>
        )}
      </header>

      <section className="followup-summary" aria-label="Follow-up summary">
        {groupOptions.map((option) => (
          <button
            className={`followup-counter ${activeGroup === option.id ? 'active' : ''} state-${option.color}`}
            key={option.id}
            onClick={() => chooseGroup(option.id)}
            aria-pressed={activeGroup === option.id}
          >
            <strong>{counts[option.id].toLocaleString('en-NG')}</strong>
            <span>{option.label}</span>
          </button>
        ))}
      </section>

      <div className="followup-toolbar">
        <div className="followup-tabs" role="tablist" aria-label="Follow-up groups">
          {groupOptions.map((option) => (
            <button
              role="tab"
              aria-selected={activeGroup === option.id}
              className={activeGroup === option.id ? 'active' : ''}
              key={option.id}
              onClick={() => chooseGroup(option.id)}
            >
              {option.label}
              <span>{counts[option.id]}</span>
            </button>
          ))}
        </div>
        {user.role === 'owner' && (
          <Button
            className="followup-filter-trigger"
            variant="secondary"
            onClick={() => setFilterSheetOpen(true)}
          >
            Handled by ·{' '}
            {agentFilter === 'all'
              ? 'All'
              : agentFilter === user.id
                ? 'Owner'
                : agents.find((agent) => agent.id === agentFilter)?.name}
          </Button>
        )}
      </div>

      {visibleLeads.length === 0 ? (
        <Card className="followup-empty-card">
          <EmptyState
            icon={<CheckCircle2 size={24} />}
            title={
              activeGroup === 'due-today' || activeGroup === 'overdue'
                ? 'All caught up'
                : activeGroup === 'upcoming'
                  ? 'Nothing scheduled yet'
                  : 'No unscheduled leads'
            }
            description={
              activeGroup === 'due-today' || activeGroup === 'overdue'
                ? 'There are no follow-ups in this group right now.'
                : activeGroup === 'upcoming'
                  ? 'New follow-up dates will appear here.'
                  : 'Every active lead already has a next step.'
            }
          />
        </Card>
      ) : (
        <div className="followup-groups">
          {byUpcomingGroup.map(({ label, leads: groupLeads }) =>
            groupLeads.length ? (
              <section className="followup-group" key={label || activeGroup}>
                {label && <h2>{label}</h2>}
                <div className="followup-list">
                  {groupLeads.map((lead) => (
                    <LeadFollowUpCard
                      key={lead.id}
                      lead={lead}
                      group={activeGroup}
                      onLogOutcome={setOutcomeLead}
                      onSchedule={setScheduleLead}
                    />
                  ))}
                </div>
              </section>
            ) : null,
          )}
        </div>
      )}

      <Card className="followup-automation">
        <div className="automation-icon" aria-hidden="true">
          <Mail size={18} />
        </div>
        <div>
          <div className="followup-automation-head">
            <h2>Planned automation</h2>
            <Badge variant="neutral">Preview – requires backend</Badge>
          </div>
          <p className="muted">
            Daily email reminders can help your team catch due and overdue follow-ups. This preview
            is not connected to an email service.
          </p>
        </div>
      </Card>

      {outcomeLead && (
        <FollowUpOutcomeSheet
          lead={outcomeLead}
          onClose={() => setOutcomeLead(undefined)}
          onSave={saveOutcome}
        />
      )}
      {scheduleLead && (
        <BottomSheet
          title={`${scheduleLead.nextFollowUpDate ? 'Reschedule' : 'Schedule'} · ${scheduleLead.name}`}
          onClose={() => {
            setScheduleLead(undefined);
            setCustomScheduleDate('');
          }}
        >
          <p className="muted">Choose a quick date or set a custom follow-up.</p>
          <div className="followup-schedule-presets">
            {[
              ['Tomorrow', 1],
              ['In 3 days', 3],
              ['Next week', 7],
            ].map(([label, days]) => (
              <Button
                variant="secondary"
                key={label}
                onClick={() => void scheduleLeadForDate(getScheduledDate(Number(days)))}
              >
                {label}
              </Button>
            ))}
          </div>
          <Input
            id="followup-custom-date"
            name="customDate"
            label="Custom date"
            type="date"
            min={today()}
            value={customScheduleDate}
            onChange={(event) => setCustomScheduleDate(event.target.value)}
          />
          <div className="form-actions">
            <Button variant="ghost" onClick={() => setScheduleLead(undefined)}>
              Cancel
            </Button>
            <Button
              disabled={!customScheduleDate}
              onClick={() => void scheduleLeadForDate(customScheduleDate)}
            >
              {scheduleLead.nextFollowUpDate ? 'Save date' : 'Schedule'}
            </Button>
          </div>
        </BottomSheet>
      )}
      {filterSheetOpen && user.role === 'owner' && (
        <BottomSheet title="Filter by handler" onClose={() => setFilterSheetOpen(false)}>
          <Select
            id="followup-agent-mobile"
            name="agentId"
            label="Handled by"
            value={agentFilter}
            onChange={(event) => setAgentFilter(event.target.value)}
          >
            <option value="all">All</option>
            <option value={user.id}>Owner (direct)</option>
            {agents
              .filter((agent) => agent.role === 'agent')
              .map((agent) => (
                <option value={agent.id} key={agent.id}>
                  {agent.name}
                </option>
              ))}
          </Select>
          <div className="form-actions">
            <Button onClick={() => setFilterSheetOpen(false)}>Done</Button>
          </div>
        </BottomSheet>
      )}
      {toastMessage && (
        <Toast
          message={toastMessage}
          undo={undoMutation ? () => void undoOutcome() : undefined}
          onClose={() => {
            if (undoTimer.current) window.clearTimeout(undoTimer.current);
            if (toastTimer.current) window.clearTimeout(toastTimer.current);
            setUndoMutation(undefined);
            setToastMessage('');
          }}
        />
      )}
    </div>
  );
}
