import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Activity,
  ArrowDown,
  ArrowUp,
  Check,
  ChevronRight,
  Phone,
  RotateCw,
  ChevronDown,
} from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { useCurrentUser } from '../../context/UserContext';
import { formatCompactMoney, formatMoney } from '../../lib/currency';
import { useDisplayCurrency } from '../../context/DisplayCurrencyContext';
import type { DisplayCurrency } from '../../types';
import { formatDate } from '../../lib/dates';
import { formatNigerianPhone, normalizeNigerianPhone } from '../../lib/phones';
import {
  overviewKpis,
  pipelineFunnel,
  followUpCounts,
  revenueForMonth,
  countLeadsByAgent,
  sourceConversions,
  followUpState,
} from '../../lib/selectors';
import { agentsService, eventsService, leadsService } from '../../services';
import type { Agent, Lead, LeadEvent } from '../../types';
import { Avatar, Badge, Button, Card, EmptyState, Skeleton } from '../ui';
import { BottomSheet } from '../ui/BottomSheet';

type Snapshot = { leads: Lead[]; events: LeadEvent[]; agents: Agent[] };
const EMPTY_LEADS: Lead[] = [];
const EMPTY_EVENTS: LeadEvent[] = [];
const eventLabels: Record<LeadEvent['type'], string> = {
  lead_created: 'added a lead',
  lead_updated: 'updated a lead',
  lead_removed: 'removed a lead',
  assigned: 'reassigned a lead',
  contacted: 'contacted a lead',
  interested: 'marked a lead interested',
  meeting_booked: 'booked a meeting',
  meeting_completed: 'completed a meeting',
  followup_scheduled: 'scheduled a follow-up',
  followup_completed: 'completed a follow-up',
  followup_outcome: 'logged a follow-up outcome',
  won: 'closed a sale',
  lost: 'marked a lead lost',
};
const toInputDate = (date: Date) =>
  `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;

function LoadingOverview() {
  return (
    <div className="overview-loading" aria-label="Loading overview">
      {Array.from({ length: 11 }, (_, index) => (
        <Skeleton key={index} height={index < 7 ? 116 : 230} />
      ))}
    </div>
  );
}

export function OverviewPage() {
  const { user } = useCurrentUser();
  const currencyState = useDisplayCurrency();
  const navigate = useNavigate();
  const [snapshot, setSnapshot] = useState<Snapshot>();
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [attentionTab, setAttentionTab] = useState<'due-today' | 'overdue'>('due-today');
  const [reschedule, setReschedule] = useState<Lead>();
  const [customDate, setCustomDate] = useState('');
  const [toast, setToast] = useState('');
  const [now] = useState(() => new Date());
  const [currencyOpen, setCurrencyOpen] = useState(false);

  const load = useCallback(
    async (showLoading = true) => {
      if (showLoading) setLoading(true);
      setError('');
      try {
        const [leads, events, people] = await Promise.all([
          leadsService.list(user),
          eventsService.list(),
          agentsService.list(),
        ]);
        setSnapshot({
          leads,
          events: events.filter((event) => leads.some((lead) => lead.id === event.leadId)),
          agents: people,
        });
      } catch {
        setError('We could not load your overview. Try again.');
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
    };
  }, [load]);

  const leads = snapshot?.leads ?? EMPTY_LEADS;
  const events = snapshot?.events ?? EMPTY_EVENTS;
  const kpis = useMemo(() => overviewKpis(leads, events, now), [leads, events, now]);
  const funnel = useMemo(() => pipelineFunnel(leads, events), [leads, events]);
  const sources = useMemo(() => sourceConversions(leads).filter((row) => row.count), [leads]);
  const attention = leads
    .filter((lead) => followUpState(lead, now) === attentionTab)
    .sort((a, b) => (a.nextFollowUpDate ?? '').localeCompare(b.nextFollowUpDate ?? ''));
  const activity = [...events].sort((a, b) => b.at.localeCompare(a.at)).slice(0, 6);
  const monthlyRevenue = revenueForMonth(leads, now);
  const displayCurrency = currencyState.snapshot ? currencyState.currency : 'NGN';

  const refreshAfter = async (work: () => Promise<unknown>, message: string) => {
    await work();
    await load(false);
    setToast(message);
  };
  const markDone = (lead: Lead) => {
    setSnapshot((current) =>
      current
        ? {
            ...current,
            leads: current.leads.map((item) =>
              item.id === lead.id ? { ...item, nextFollowUpDate: undefined } : item,
            ),
          }
        : current,
    );
    void refreshAfter(() => leadsService.completeFollowUp(lead.id, user), 'Follow-up marked done');
  };
  const schedule = (preset: 'tomorrow' | 'three' | 'week' | 'custom') => {
    if (!reschedule) return;
    let date: Date;
    if (preset === 'custom') {
      if (!customDate) return;
      date = new Date(`${customDate}T12:00:00`);
    } else {
      date = new Date();
      date.setDate(date.getDate() + (preset === 'tomorrow' ? 1 : preset === 'three' ? 3 : 7));
    }
    const nextFollowUpDate = date.toISOString();
    setSnapshot((current) =>
      current
        ? {
            ...current,
            leads: current.leads.map((item) =>
              item.id === reschedule.id ? { ...item, nextFollowUpDate } : item,
            ),
          }
        : current,
    );
    void refreshAfter(
      () => leadsService.rescheduleFollowUp(reschedule.id, nextFollowUpDate, user),
      'Follow-up rescheduled',
    );
    setReschedule(undefined);
    setCustomDate('');
  };

  if (loading) return <LoadingOverview />;
  if (error)
    return (
      <div className="page">
        <EmptyState
          icon={<RotateCw size={24} />}
          title="Overview unavailable"
          description={error}
        />
        <Button onClick={() => void load()}>Retry</Button>
      </div>
    );
  if (!snapshot) return null;

  const subtitle =
    user.role === 'owner'
      ? 'Business-wide performance across your team.'
      : `Your leads and follow-ups, ${user.name.split(' ')[0]}.`;
  const { overdue: overdueCount, dueToday: dueCount } = followUpCounts(leads, now);

  return (
    <div className="page overview-page">
      <div className="overview-heading">
        <div>
          <p className="overview-date">{formatDate(new Date().toISOString())}</p>
          <h1>
            Good{' '}
            {new Date().getHours() < 12
              ? 'morning'
              : new Date().getHours() < 17
                ? 'afternoon'
                : 'evening'}
            , {user.name.split(' ')[0]}
          </h1>
          <p className="muted">{subtitle}</p>
        </div>
      </div>
      {leads.length === 0 ? (
        <Card>
          <EmptyState
            icon={<Activity size={24} />}
            title="No leads yet"
            description="New prospects assigned to you will appear here."
          />
          <Button onClick={() => navigate('/leads/new')}>Add your first lead</Button>
        </Card>
      ) : (
        <>
          <section className="kpi-grid" aria-label="Key performance indicators">
            {kpis.map((item) => (
              <Card
                key={item.key}
                className={`overview-kpi ${item.key === 'overdue' ? 'kpi-overdue' : item.key === 'due' ? 'kpi-due' : ''}`}
              >
                <span>{item.label}</span>
                <strong>{item.value.toLocaleString('en-NG')}</strong>
                <small
                  className={
                    !item.delta
                      ? 'kpi-helper'
                      : item.delta.improved
                        ? 'delta-good'
                        : item.delta.direction === 'flat'
                          ? ''
                          : 'delta-bad'
                  }
                >
                  {item.delta?.direction === 'up' ? (
                    <ArrowUp size={13} />
                  ) : item.delta?.direction === 'down' ? (
                    <ArrowDown size={13} />
                  ) : item.delta ? (
                    <span aria-label="No change">→</span>
                  ) : null}
                  {item.delta
                    ? `${item.delta.change > 0 ? '+' : ''}${item.delta.change} ${item.deltaLabel}`
                    : item.deltaLabel}
                </small>
              </Card>
            ))}
          </section>
          {user.role === 'owner' && (
            <Card className="revenue-card">
              <div>
                <span className="muted">Revenue this month</span>
                <strong>
                  {formatMoney(monthlyRevenue, displayCurrency, currencyState.snapshot?.rates)}
                </strong>
                <small className="money-compact">
                  {formatCompactMoney(
                    monthlyRevenue,
                    displayCurrency,
                    currencyState.snapshot?.rates,
                  )}
                </small>
                {currencyState.error && currencyState.snapshot && (
                  <small>Rates last updated {formatDate(currencyState.snapshot.updatedAt)}</small>
                )}
              </div>
              <button
                className="revenue-mark"
                aria-label="Change display currency"
                onClick={() => setCurrencyOpen(true)}
                title="Change display currency"
              >
                <span>
                  {displayCurrency === 'NGN'
                    ? '₦'
                    : displayCurrency === 'USD'
                      ? '$'
                      : displayCurrency === 'EUR'
                        ? '€'
                        : '£'}
                </span>
                <ChevronDown size={14} />
              </button>
            </Card>
          )}
          <div className="overview-grid">
            <section className="overview-primary">
              <Card className="attention-card">
                <div className="section-head">
                  <div>
                    <h2>Needs attention</h2>
                    <p className="muted">Follow-ups that need a response</p>
                  </div>
                  <div className="attention-tabs">
                    <button
                      aria-pressed={attentionTab === 'due-today'}
                      onClick={() => setAttentionTab('due-today')}
                    >
                      Due today <b>{dueCount}</b>
                    </button>
                    <button
                      aria-pressed={attentionTab === 'overdue'}
                      onClick={() => setAttentionTab('overdue')}
                    >
                      Overdue <b>{overdueCount}</b>
                    </button>
                  </div>
                </div>
                {attention.length === 0 ? (
                  <p className="attention-empty">
                    {attentionTab === 'due-today'
                      ? 'No follow-ups due today.'
                      : 'No overdue follow-ups.'}
                  </p>
                ) : (
                  <div className="attention-list">
                    {attention.slice(0, 5).map((lead) => (
                      <article key={lead.id} className="attention-row">
                        <Avatar name={lead.name} size="sm" />
                        <div className="attention-person">
                          <b>{lead.name}</b>
                          <span>{lead.property ?? 'Property not specified'}</span>
                          <div className="attention-contact">
                            <a href={`tel:${lead.phone}`}>
                              <Phone size={13} /> {formatNigerianPhone(lead.phone)}
                            </a>
                            <a
                              href={`https://wa.me/${(normalizeNigerianPhone(lead.phone) ?? lead.phone).replace(/\D/g, '')}`}
                              target="_blank"
                              rel="noreferrer"
                              aria-label={`WhatsApp ${lead.name}`}
                            >
                              WhatsApp
                            </a>
                          </div>
                        </div>
                        <span className={`follow-copy ${attentionTab}`}>
                          {attentionTab === 'overdue'
                            ? `${Math.max(1, Math.floor((now.getTime() - new Date(lead.nextFollowUpDate ?? '').getTime()) / 86400000))} days overdue`
                            : 'Due today'}
                        </span>
                        <div className="attention-actions">
                          <Button variant="secondary" onClick={() => markDone(lead)}>
                            <Check size={14} /> Mark done
                          </Button>
                          <Button variant="ghost" onClick={() => setReschedule(lead)}>
                            Reschedule
                          </Button>
                        </div>
                      </article>
                    ))}
                  </div>
                )}
              </Card>
              <div className="overview-two-col">
                <Card className="pipeline-card">
                  <div className="section-head">
                    <h2>Pipeline</h2>
                  </div>
                  <p className="muted">
                    Stage counts reflect recorded events; leads may skip stages.
                  </p>
                  <div className="pipeline-list">
                    {funnel.map((stage, index) => (
                      <div className="pipeline-stage" key={stage.status}>
                        <span className="stage-name">
                          <i>{index + 1}</i>
                          {stage.status}
                        </span>
                        <b>{stage.count}</b>
                        <span className="stage-conversion">
                          {stage.conversion === null ? '—' : `${Math.round(stage.conversion)}%`}
                        </span>
                      </div>
                    ))}
                  </div>
                  <small className="hint">
                    Conversion compares unique leads recorded in each stage with the prior stage.
                  </small>
                </Card>
                <Card className="sources-card">
                  <div className="section-head">
                    <h2>Lead sources</h2>
                  </div>
                  {sources.map((row) => (
                    <div className="source-row" key={row.source}>
                      <div>
                        <span>{row.source}</span>
                        <b>{row.count}</b>
                      </div>
                      <div className="source-bar">
                        <i
                          style={{
                            width: `${Math.max(4, (row.count / Math.max(...sources.map((item) => item.count))) * 100)}%`,
                          }}
                        />
                      </div>
                      <small>
                        {row.conversion === null ? '—' : `${Math.round(row.conversion)}% converted`}
                      </small>
                    </div>
                  ))}
                </Card>
              </div>
              <Card className="recent-card">
                <div className="section-head">
                  <h2>Recent leads</h2>
                  <button className="text-link" onClick={() => navigate('/leads')}>
                    View all <ChevronRight size={15} />
                  </button>
                </div>
                <div className="recent-list">
                  {[...leads]
                    .sort((a, b) => b.dateReceived.localeCompare(a.dateReceived))
                    .slice(0, 5)
                    .map((lead) => (
                      <button
                        className="recent-row"
                        key={lead.id}
                        onClick={() => navigate(`/leads/${lead.id}`)}
                      >
                        <Avatar name={lead.name} size="sm" />
                        <span>
                          <b>{lead.name}</b>
                          <small>{lead.property ?? lead.source}</small>
                        </span>
                        <Badge>{lead.status}</Badge>
                      </button>
                    ))}
                </div>
              </Card>
            </section>
            <aside className="overview-secondary">
              {user.role === 'owner' && (
                <Card className="team-summary">
                  <div className="section-head">
                    <h2>Team</h2>
                    <button className="text-link" onClick={() => navigate('/team')}>
                      View team <ChevronRight size={14} />
                    </button>
                  </div>
                  {snapshot.agents
                    .filter((agent) => agent.role === 'agent')
                    .map((agent) => (
                      <div className="team-row" key={agent.id}>
                        <Avatar name={agent.name} size="sm" />
                        <span>{agent.name}</span>
                        <b>{countLeadsByAgent(leads, agent.id)}</b>
                      </div>
                    ))}
                  <div className="team-row" key="owner-direct">
                    <Avatar name={user.name} size="sm" />
                    <span>Owner (direct)</span>
                    <b>{countLeadsByAgent(leads, user.id)}</b>
                  </div>
                </Card>
              )}
              <Card className="activity-card">
                <details className="mobile-activity-details">
                  <summary>Recent activity</summary>
                  <div className="activity-contents">
                    <div className="section-head desktop-activity-head">
                      <h2>Recent activity</h2>
                    </div>
                    {activity.map((event) => {
                      const lead = leads.find((item) => item.id === event.leadId);
                      const agent = snapshot.agents.find((item) => item.id === event.agentId);
                      if (!lead) return null;
                      return (
                        <div className="activity-row" key={event.id}>
                          <span className="activity-dot" />
                          <div>
                            <p>
                              <b>{agent?.name.split(' ')[0] ?? 'Agent'}</b>{' '}
                              {eventLabels[event.type]} <b>{lead.name}</b>
                            </p>
                            <small>{formatDate(event.at)}</small>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </details>
              </Card>
            </aside>
          </div>
        </>
      )}
      {reschedule && (
        <BottomSheet
          title={`Reschedule ${reschedule.name}`}
          onClose={() => setReschedule(undefined)}
        >
          <p className="muted">Choose a follow-up date.</p>
          <div className="reschedule-presets">
            <Button variant="secondary" onClick={() => schedule('tomorrow')}>
              Tomorrow
            </Button>
            <Button variant="secondary" onClick={() => schedule('three')}>
              In 3 days
            </Button>
            <Button variant="secondary" onClick={() => schedule('week')}>
              Next week
            </Button>
          </div>
          <label className="custom-date-label" htmlFor="custom-follow-date">
            Custom date
          </label>
          <div className="custom-date-row">
            <input
              id="custom-follow-date"
              className="input"
              type="date"
              min={toInputDate(new Date())}
              value={customDate}
              onChange={(event) => setCustomDate(event.target.value)}
            />
            <Button onClick={() => schedule('custom')} disabled={!customDate}>
              Save date
            </Button>
          </div>
        </BottomSheet>
      )}
      {currencyOpen && (
        <div
          className="currency-scrim"
          onMouseDown={(event) => event.target === event.currentTarget && setCurrencyOpen(false)}
        >
          <section
            className="currency-popover"
            role="dialog"
            aria-modal="true"
            aria-label="Display currency"
          >
            <header>
              <b>Display currency</b>
              <button
                className="icon-action"
                onClick={() => setCurrencyOpen(false)}
                aria-label="Close currency selector"
              >
                ×
              </button>
            </header>
            <div className="currency-options">
              {(
                [
                  ['NGN', '₦', 'Nigerian Naira'],
                  ['USD', '$', 'US Dollar'],
                  ['EUR', '€', 'Euro'],
                  ['GBP', '£', 'British Pound'],
                ] as [DisplayCurrency, string, string][]
              ).map(([code, symbol, label]) => (
                <button
                  key={code}
                  disabled={code !== 'NGN' && !currencyState.snapshot}
                  aria-pressed={displayCurrency === code}
                  onClick={() => currencyState.setCurrency(code)}
                >
                  <span>
                    <b>{symbol}</b> {label} <small>({code})</small>
                  </span>
                  <span>
                    {currencyState.snapshot && code !== 'NGN'
                      ? `· ₦${(currencyState.snapshot.rates.NGN / currencyState.snapshot.rates[code]).toLocaleString('en-NG', { maximumFractionDigits: 0 })}`
                      : displayCurrency === code
                        ? 'Selected'
                        : ''}
                  </span>
                </button>
              ))}
            </div>
            {currencyState.loading && <Skeleton height={38} />}
            {currencyState.error && !currencyState.snapshot && (
              <p className="muted">
                Rates unavailable offline. Connect to the internet to view USD, EUR and GBP.{' '}
                <Button variant="secondary" onClick={currencyState.retry}>
                  Retry
                </Button>
              </p>
            )}
            {currencyState.error && currencyState.snapshot && (
              <p className="muted">
                Rates last updated {formatDate(currencyState.snapshot.updatedAt)}.{' '}
                <Button variant="secondary" onClick={currencyState.retry}>
                  Retry
                </Button>
              </p>
            )}
            {currencyState.snapshot && (
              <>
                <p className="currency-rate-note">
                  1 USD = ₦
                  {currencyState.snapshot.rates.NGN.toLocaleString('en-NG', {
                    maximumFractionDigits: 2,
                  })}{' '}
                  · Updated {new Date(currencyState.snapshot.updatedAt).toLocaleString('en-NG')} ·
                  Source: {currencyState.snapshot.source}
                </p>
                <p className="muted">
                  Converted at today’s rate, not the rate on the day of each sale.
                </p>
              </>
            )}
          </section>
        </div>
      )}
      {toast && (
        <div role="status" className="toast success">
          <Check size={16} />
          {toast}
          <button onClick={() => setToast('')} aria-label="Dismiss">
            ×
          </button>
        </div>
      )}
    </div>
  );
}
