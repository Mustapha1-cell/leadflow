import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  Camera,
  Globe2,
  MapPin,
  MessageCircle,
  MoreHorizontal,
  Phone,
  Search,
  UsersRound,
  X,
} from 'lucide-react';
import { useCurrentUser } from '../../context/UserContext';
import { useDisplayCurrency } from '../../context/DisplayCurrencyContext';
import { formatCompactMoney, formatMoney } from '../../lib/currency';
import { selectLeads } from '../../lib/leadSelectors';
import { normalizeNigerianPhone } from '../../lib/phones';
import { formatNigerianPhone } from '../../lib/phones';
import { formatDate } from '../../lib/dates';
import { leadsService, agentsService } from '../../services';
import type { Agent, Lead, LeadSource, LeadStatus } from '../../types';
import { Avatar, Badge, Button, Card, EmptyState, Skeleton } from '../ui';
import { BottomSheet } from '../ui/BottomSheet';

const statuses: LeadStatus[] = ['New', 'Interested', 'Meeting Booked', 'Won', 'Lost'];
const sources: LeadSource[] = [
  'WhatsApp',
  'Instagram',
  'Phone call',
  'Referral',
  'Website',
  'Walk-in',
];
const states = ['due-today', 'overdue', 'upcoming', 'unscheduled', 'closed'] as const;
const stateLabel: Record<(typeof states)[number], string> = {
  'due-today': 'Due today',
  overdue: 'Overdue',
  upcoming: 'Upcoming',
  unscheduled: 'Unscheduled',
  closed: 'Closed',
};

export function LeadsPage() {
  const { user } = useCurrentUser();
  const currencyState = useDisplayCurrency();
  const displayCurrency = currencyState.snapshot ? currencyState.currency : 'NGN';
  const navigate = useNavigate();
  const [leads, setLeads] = useState<Lead[]>([]);
  const [agents, setAgents] = useState<Agent[]>([]);
  const [query, setQuery] = useState('');
  const [status, setStatus] = useState('');
  const [source, setSource] = useState('');
  const [agentId, setAgentId] = useState('');
  const [followUp, setFollowUp] = useState('');
  const [filtersOpen, setFiltersOpen] = useState(false);
  const [sort, setSort] = useState<'newest' | 'next-follow-up' | 'name'>('newest');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [menuLead, setMenuLead] = useState<Lead>();
  const [scheduleLead, setScheduleLead] = useState<Lead>();
  const [limit, setLimit] = useState(20);
  const [now] = useState(() => new Date());
  const load = useCallback(async () => {
    setError('');
    try {
      const [items, people] = await Promise.all([leadsService.list(user), agentsService.list()]);
      setLeads(items);
      setAgents(people);
    } catch {
      setError('Could not load leads. Please try again.');
    } finally {
      setLoading(false);
    }
  }, [user]);
  useEffect(() => {
    const timer = window.setTimeout(() => void load(), 0);
    window.addEventListener('leadflow:changed', load);
    return () => {
      window.clearTimeout(timer);
      window.removeEventListener('leadflow:changed', load);
    };
  }, [load]);
  const filtered = useMemo(
    () =>
      selectLeads(leads, {
        query,
        status: (status as LeadStatus) || undefined,
        source: (source as LeadSource) || undefined,
        agentId: user.role === 'owner' ? agentId || undefined : undefined,
        followUp: (followUp as (typeof states)[number]) || undefined,
        sort,
      }),
    [leads, query, status, source, agentId, followUp, sort, user.role],
  );
  const clear = () => {
    setQuery('');
    setStatus('');
    setSource('');
    setAgentId('');
    setFollowUp('');
  };
  const activeFilters = [
    status && ['Status', status],
    source && ['Source', source],
    agentId && ['Agent', agents.find((a) => a.id === agentId)?.name],
    followUp && ['Follow-up', stateLabel[followUp as (typeof states)[number]]],
  ].filter(Boolean) as string[][];
  const updateStatus = async (lead: Lead, next: LeadStatus) => {
    if (next === 'Won' || next === 'Lost') {
      setMenuLead(undefined);
      navigate(`/leads/${lead.id}/edit?outcome=${next}`);
      return;
    }
    await leadsService.update(
      lead.id,
      {
        status: next,
      },
      user,
    );
    setMenuLead(undefined);
  };
  if (loading)
    return (
      <div className="page">
        <Skeleton height={64} />
        {Array.from({ length: 5 }, (_, i) => (
          <Skeleton key={i} height={76} />
        ))}
      </div>
    );
  if (error)
    return (
      <div className="page">
        <EmptyState icon={<UsersRound size={24} />} title="Leads unavailable" description={error} />
        <Button onClick={() => void load()}>Retry</Button>
      </div>
    );
  return (
    <div className="page leads-page">
      <header className="page-heading">
        <div>
          <p className="eyebrow">LEAD MANAGEMENT</p>
          <h1>Leads</h1>
          <p className="muted">
            {filtered.length} of {leads.length} leads
          </p>
        </div>
      </header>
      <Card className="lead-toolbar">
        <label className="lead-search">
          <Search size={17} />
          <input
            aria-label="Search leads"
            placeholder="Search name, phone or property"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
        </label>
        <Button
          variant="secondary"
          className="filters-trigger"
          onClick={() => setFiltersOpen((open) => !open)}
          aria-expanded={filtersOpen}
        >
          Filters
          {activeFilters.length > 0 && (
            <span className="filter-count" aria-label={`${activeFilters.length} active filters`}>
              {activeFilters.length}
            </span>
          )}
        </Button>
        <label className="filter-select toolbar-sort">
          <span>Sort</span>
          <select value={sort} onChange={(e) => setSort(e.target.value as typeof sort)}>
            <option value="newest">Newest</option>
            <option value="next-follow-up">Next follow-up</option>
            <option value="name">Name</option>
          </select>
        </label>
        <div className={`filters-popover ${filtersOpen ? 'is-open' : ''}`}>
          <label className="filter-select">
            <span>Status</span>
            <select value={status} onChange={(e) => setStatus(e.target.value)}>
              <option value="">All statuses</option>
              {statuses.map((v) => (
                <option key={v}>{v}</option>
              ))}
            </select>
          </label>
          <label className="filter-select">
            <span>Source</span>
            <select value={source} onChange={(e) => setSource(e.target.value)}>
              <option value="">All sources</option>
              {sources.map((v) => (
                <option key={v}>{v}</option>
              ))}
            </select>
          </label>
          {user.role === 'owner' && (
            <label className="filter-select">
              <span>Handled by</span>
              <select value={agentId} onChange={(e) => setAgentId(e.target.value)}>
                <option value="">All agents</option>
                <option value={user.id}>Owner (direct)</option>
                {agents
                  .filter((a) => a.role === 'agent')
                  .map((a) => (
                    <option value={a.id} key={a.id}>
                      {a.name}
                    </option>
                  ))}
              </select>
            </label>
          )}
          <label className="filter-select">
            <span>Follow-up</span>
            <select value={followUp} onChange={(e) => setFollowUp(e.target.value)}>
              <option value="">Any state</option>
              {states.map((v) => (
                <option value={v} key={v}>
                  {stateLabel[v]}
                </option>
              ))}
            </select>
          </label>
        </div>
      </Card>
      {filtersOpen && (
        <div className="mobile-filter-sheet">
          <BottomSheet title="Filters" onClose={() => setFiltersOpen(false)}>
            <div className="mobile-filter-fields">
              <label className="filter-select">
                <span>Status</span>
                <select value={status} onChange={(e) => setStatus(e.target.value)}>
                  <option value="">All statuses</option>
                  {statuses.map((v) => (
                    <option key={v}>{v}</option>
                  ))}
                </select>
              </label>
              <label className="filter-select">
                <span>Source</span>
                <select value={source} onChange={(e) => setSource(e.target.value)}>
                  <option value="">All sources</option>
                  {sources.map((v) => (
                    <option key={v}>{v}</option>
                  ))}
                </select>
              </label>
              {user.role === 'owner' && (
                <label className="filter-select">
                  <span>Handled by</span>
                  <select value={agentId} onChange={(e) => setAgentId(e.target.value)}>
                    <option value="">All agents</option>
                    <option value={user.id}>Owner (direct)</option>
                    {agents
                      .filter((a) => a.role === 'agent')
                      .map((a) => (
                        <option value={a.id} key={a.id}>
                          {a.name}
                        </option>
                      ))}
                  </select>
                </label>
              )}
              <label className="filter-select">
                <span>Follow-up</span>
                <select value={followUp} onChange={(e) => setFollowUp(e.target.value)}>
                  <option value="">Any state</option>
                  {states.map((v) => (
                    <option value={v} key={v}>
                      {stateLabel[v]}
                    </option>
                  ))}
                </select>
              </label>
            </div>
            <div className="filter-sheet-actions">
              <Button variant="secondary" onClick={clear}>
                Clear all
              </Button>
              <Button onClick={() => setFiltersOpen(false)}>Show {filtered.length} leads</Button>
            </div>
          </BottomSheet>
        </div>
      )}
      {activeFilters.length > 0 && (
        <div className="filter-chips">
          {activeFilters.map(([kind, value]) => (
            <button
              key={kind}
              onClick={() => {
                const clearByKind: Record<string, () => void> = {
                  Status: () => setStatus(''),
                  Source: () => setSource(''),
                  Agent: () => setAgentId(''),
                  'Follow-up': () => setFollowUp(''),
                };
                clearByKind[kind]?.();
              }}
            >
              {kind}: {value} <X size={13} />
            </button>
          ))}
          <button className="clear-filters" onClick={clear}>
            Clear all
          </button>
        </div>
      )}
      {filtered.length === 0 ? (
        <Card>
          <EmptyState
            icon={<UsersRound size={24} />}
            title={leads.length ? 'No leads match your filters' : 'No leads yet'}
            description={
              leads.length
                ? 'Try clearing a filter or search term.'
                : 'Add a lead to start tracking prospects.'
            }
          />
          <Button onClick={() => (leads.length ? clear() : navigate('/leads/new'))}>
            {leads.length ? 'Clear filters' : 'Add your first lead'}
          </Button>
        </Card>
      ) : (
        <>
          <Card className="leads-table-card">
            <div className="table-scroll">
              <table className="leads-table">
                <thead>
                  <tr>
                    <th>Prospect</th>
                    <th>Contact</th>
                    <th>Property</th>
                    <th>Source</th>
                    <th>Status</th>
                    <th>Sale value</th>
                    <th>Handled by</th>
                    <th>Follow-up</th>
                    <th />
                  </tr>
                </thead>
                <tbody>
                  {filtered.slice(0, limit).map((lead) => (
                    <tr key={lead.id} onClick={() => navigate(`/leads/${lead.id}`)}>
                      <td>
                        <b>{lead.name}</b>
                      </td>
                      <td className="phone-nowrap">{formatNigerianPhone(lead.phone)}</td>
                      <td className="property-cell" title={lead.property ?? '—'}>
                        {lead.property ?? '—'}
                      </td>
                      <td>
                        <span className="lead-source">
                          <SourceIcon source={lead.source} />
                          {lead.source}
                        </span>
                      </td>
                      <td>
                        <Badge>{lead.status}</Badge>
                      </td>
                      <td>
                        {lead.status === 'Won' && lead.saleValue
                          ? formatMoney(
                              lead.saleValue,
                              displayCurrency,
                              currencyState.snapshot?.rates,
                            )
                          : '—'}
                      </td>
                      <td>
                        <span className="agent-cell">
                          <Avatar
                            size="sm"
                            name={agents.find((a) => a.id === lead.agentId)?.name ?? 'Agent'}
                          />
                          {agents.find((a) => a.id === lead.agentId)?.name.split(' ')[0]}
                        </span>
                      </td>
                      <td>
                        <Badge className={`follow-${followUpStateValue(lead, now)}`}>
                          {lead.nextFollowUpDate
                            ? `${stateLabel[followUpStateValue(lead, now)]} · ${formatDate(lead.nextFollowUpDate)}`
                            : stateLabel[followUpStateValue(lead, now)]}
                        </Badge>
                      </td>
                      <td onClick={(e) => e.stopPropagation()}>
                        <button
                          className="icon-action"
                          aria-label={`More actions for ${lead.name}`}
                          onClick={() => setMenuLead(lead)}
                        >
                          <MoreHorizontal size={18} />
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <div className="lead-cards">
              {filtered.slice(0, limit).map((lead) => (
                <article
                  key={lead.id}
                  className="lead-mobile-card"
                  onClick={() => navigate(`/leads/${lead.id}`)}
                >
                  <div className="lead-card-head">
                    <Avatar name={lead.name} />
                    <div>
                      <b>{lead.name}</b>
                      <small>{lead.property ?? 'Property not specified'}</small>
                      <small className="phone-nowrap">
                        <a
                          href={`tel:${normalizeNigerianPhone(lead.phone) ?? lead.phone}`}
                          onClick={(event) => event.stopPropagation()}
                        >
                          {formatNigerianPhone(lead.phone)}
                        </a>
                      </small>
                    </div>
                    <Badge>{lead.status}</Badge>
                  </div>
                  <div className="lead-card-meta">
                    <span className="lead-source">
                      <SourceIcon source={lead.source} />
                      {lead.source}
                    </span>
                    <span>
                      Handled by · {agents.find((a) => a.id === lead.agentId)?.name ?? 'Owner'}
                      {lead.agentId === user.id && user.role === 'owner' ? ' (Owner)' : ''}
                    </span>
                  </div>
                  {lead.status === 'Won' && lead.saleValue && (
                    <div className="lead-sale-value money-stack">
                      <small>Sale value</small>
                      <strong>
                        {formatMoney(
                          lead.saleValue,
                          displayCurrency,
                          currencyState.snapshot?.rates,
                        )}
                      </strong>
                      <small>
                        {formatCompactMoney(
                          lead.saleValue,
                          displayCurrency,
                          currencyState.snapshot?.rates,
                        )}
                      </small>
                    </div>
                  )}
                  <div className="lead-card-foot">
                    <Badge className={`follow-${followUpStateValue(lead, now)}`}>
                      {stateLabel[followUpStateValue(lead, now)]}
                      {followUpStateValue(lead, now) === 'overdue' && lead.nextFollowUpDate
                        ? ` · ${Math.max(1, Math.ceil((now.getTime() - new Date(lead.nextFollowUpDate).getTime()) / 86400000))} days`
                        : ''}
                    </Badge>
                    <button
                      className="icon-action"
                      aria-label={`More actions for ${lead.name}`}
                      onClick={(e) => {
                        e.stopPropagation();
                        setMenuLead(lead);
                      }}
                    >
                      <MoreHorizontal size={18} />
                    </button>
                  </div>
                </article>
              ))}
            </div>
            {filtered.length > limit && (
              <div className="load-more">
                <Button variant="secondary" onClick={() => setLimit((n) => n + 20)}>
                  Load more
                </Button>
              </div>
            )}
          </Card>
        </>
      )}
      {menuLead && (
        <BottomSheet title={`Actions · ${menuLead.name}`} onClose={() => setMenuLead(undefined)}>
          <div className="lead-menu-actions">
            <a href={`tel:${menuLead.phone}`}>Call {formatNigerianPhone(menuLead.phone)}</a>
            <a
              target="_blank"
              rel="noreferrer"
              href={`https://wa.me/${(normalizeNigerianPhone(menuLead.phone) ?? menuLead.phone).replace(/\D/g, '')}`}
            >
              Open WhatsApp
            </a>
            <label>
              Change status
              <select
                value={menuLead.status}
                onChange={(e) => void updateStatus(menuLead, e.target.value as LeadStatus)}
              >
                {statuses.map((v) => (
                  <option key={v}>{v}</option>
                ))}
              </select>
            </label>
            {!['Won', 'Lost'].includes(menuLead.status) && (
              <button
                onClick={() => {
                  setScheduleLead(menuLead);
                  setMenuLead(undefined);
                }}
              >
                Schedule follow-up
              </button>
            )}
            <Link onClick={() => setMenuLead(undefined)} to={`/leads/${menuLead.id}/edit`}>
              Edit lead
            </Link>
          </div>
        </BottomSheet>
      )}
      {scheduleLead && (
        <BottomSheet
          title={`Schedule follow-up · ${scheduleLead.name}`}
          onClose={() => setScheduleLead(undefined)}
        >
          <p className="muted">Choose when to follow up.</p>
          <div className="preset-buttons">
            {[
              ['Tomorrow', 1],
              ['In 3 days', 3],
              ['Next week', 7],
            ].map(([label, days]) => (
              <Button
                variant="secondary"
                key={label}
                onClick={() => {
                  const date = new Date();
                  date.setDate(date.getDate() + Number(days));
                  void leadsService
                    .rescheduleFollowUp(scheduleLead.id, date.toISOString(), user)
                    .then(() => setScheduleLead(undefined));
                }}
              >
                {label}
              </Button>
            ))}
          </div>
          <label className="custom-date-label" htmlFor="lead-menu-date">
            Custom date
          </label>
          <input
            id="lead-menu-date"
            className="input"
            type="date"
            min={new Date().toISOString().slice(0, 10)}
            onChange={(event) => {
              if (!event.target.value) return;
              const date = new Date(`${event.target.value}T12:00:00`);
              void leadsService
                .rescheduleFollowUp(scheduleLead.id, date.toISOString(), user)
                .then(() => setScheduleLead(undefined));
            }}
          />
        </BottomSheet>
      )}
    </div>
  );
}

function followUpStateValue(lead: Lead, now: Date) {
  if (lead.status === 'Won' || lead.status === 'Lost') return 'closed';
  if (!lead.nextFollowUpDate) return 'unscheduled';
  const date = new Date(lead.nextFollowUpDate);
  const today = new Date(now);
  date.setHours(0, 0, 0, 0);
  today.setHours(0, 0, 0, 0);
  return date < today ? 'overdue' : date.getTime() === today.getTime() ? 'due-today' : 'upcoming';
}

function SourceIcon({ source }: { source: LeadSource }) {
  const Icon =
    source === 'WhatsApp'
      ? MessageCircle
      : source === 'Instagram'
        ? Camera
        : source === 'Phone call'
          ? Phone
          : source === 'Referral'
            ? UsersRound
            : source === 'Website'
              ? Globe2
              : MapPin;
  return <Icon size={14} aria-hidden="true" />;
}
