import { useCallback, useEffect, useMemo, useState, type ReactNode } from 'react';
import { ArrowUpRight, Mail } from 'lucide-react';
import { Link } from 'react-router-dom';
import { useCurrentUser } from '../../context/UserContext';
import { formatDate } from '../../lib/dates';
import { formatMoney } from '../../lib/currency';
import {
  calculateReport,
  reportInsights,
  reportMonth,
  reportMonthOptions,
} from '../../lib/reports';
import { followUpState } from '../../lib/selectors';
import { agentsService, leadsService, reportsService } from '../../services';
import type { Agent, Lead } from '../../types';
import { Avatar, Button, Card, EmptyState, Select, Skeleton } from '../ui';

type PreviewKind = 'daily' | 'business' | 'agent';
type PreviewData = { leads: Lead[]; agents: Agent[] };
type ReportPreviewData = {
  key: string;
  dataset: Awaited<ReturnType<typeof reportsService.load>>;
};
const initialMonth = () => reportMonthOptions(new Date())[1];

function EmailFrame({ children, mobile }: { children: ReactNode; mobile: boolean }) {
  return (
    <div className={`email-frame ${mobile ? 'mobile' : 'desktop'}`}>
      <div className="email-preview-banner">Preview – automation planned. No emails are sent.</div>
      <div className="email-preview-content">{children}</div>
      <footer className="email-preview-footer">LeadFlow · Business Lead Management</footer>
    </div>
  );
}

export function EmailPreviewsPage() {
  const { user, agents } = useCurrentUser();
  const [kind, setKind] = useState<PreviewKind>(() =>
    user.role === 'owner' ? 'business' : 'daily',
  );
  const [agentId, setAgentId] = useState(
    user.role === 'agent' ? user.id : (agents[1]?.id ?? user.id),
  );
  const [monthKey, setMonthKey] = useState(() => initialMonth().key);
  const [mobile, setMobile] = useState(false);
  const [data, setData] = useState<PreviewData>();
  const [dataRevision, setDataRevision] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const monthOptions = useMemo(() => reportMonthOptions(new Date()), []);
  const month = monthOptions.find((item) => item.key === monthKey) ?? initialMonth();
  const selectedAgent = agents.find((agent) => agent.id === agentId) ?? user;
  const allowedKinds: PreviewKind[] =
    user.role === 'owner' ? ['daily', 'business', 'agent'] : ['daily', 'agent'];
  const displayedKind = allowedKinds.includes(kind) ? kind : 'daily';

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const [leads, people] = await Promise.all([leadsService.list(user), agentsService.list()]);
      setData({ leads, agents: people });
    } catch {
      setError('Email preview data could not be loaded. Try again.');
    } finally {
      setLoading(false);
    }
  }, [user]);

  useEffect(() => {
    const timer = window.setTimeout(() => void load(), 0);
    const refresh = () => {
      void load();
      setDataRevision((revision) => revision + 1);
    };
    window.addEventListener('leadflow:changed', refresh);
    return () => {
      window.clearTimeout(timer);
      window.removeEventListener('leadflow:changed', refresh);
    };
  }, [load]);

  const reportView = displayedKind === 'business' ? 'business' : 'individual';
  const reportAgentId =
    displayedKind === 'agent' ? (user.role === 'owner' ? agentId : user.id) : undefined;
  const reportKey = `${reportView}:${reportAgentId ?? 'business'}:${dataRevision}`;
  const [reportPreview, setReportPreview] = useState<ReportPreviewData>();
  useEffect(() => {
    if (displayedKind === 'daily') return;
    let active = true;
    void reportsService
      .load(user, { view: reportView, agentId: reportAgentId })
      .then((result) => {
        if (active) setReportPreview({ key: reportKey, dataset: result });
      })
      .catch(() => {
        if (active) setError('Report preview data could not be loaded. Try again.');
      });
    return () => {
      active = false;
    };
  }, [dataRevision, displayedKind, reportAgentId, reportKey, reportView, user]);

  if (loading)
    return (
      <div className="page email-previews-page" aria-label="Loading email previews">
        <Skeleton height={72} />
        <Skeleton height={420} />
      </div>
    );
  if (error || !data)
    return (
      <div className="page email-previews-page">
        <EmptyState
          icon={<Mail size={24} />}
          title="Email previews unavailable"
          description={error || 'No preview data is available.'}
        />
        <Button onClick={() => void load()}>Retry</Button>
      </div>
    );

  const dailyLeads = data.leads.filter(
    (lead) => lead.agentId === user.id && ['due-today', 'overdue'].includes(followUpState(lead)),
  );
  const reportData = reportPreview?.key === reportKey ? reportPreview.dataset : undefined;
  if (displayedKind !== 'daily' && !reportData)
    return (
      <div className="page email-previews-page" aria-label="Loading report preview">
        <Skeleton height={72} />
        <Skeleton height={420} />
      </div>
    );
  const reportLeads = reportData?.leads ?? [];
  const reportEvents = reportData?.events ?? [];
  const effectiveLeads =
    displayedKind === 'agent'
      ? reportLeads.filter((lead) => lead.agentId === reportAgentId)
      : reportLeads;
  const effectiveIds = new Set(effectiveLeads.map((lead) => lead.id));
  const effectiveEvents = reportEvents.filter((event) => effectiveIds.has(event.leadId));
  const metrics = calculateReport(effectiveLeads, effectiveEvents, month);
  const previousMonth = reportMonth(month.year, month.month - 1);
  const prior = calculateReport(effectiveLeads, effectiveEvents, previousMonth);
  const insights = reportInsights(metrics, prior).slice(0, 3);
  const topSources = [...metrics.sourceRows]
    .filter((row) => row.enquiries)
    .sort((a, b) => b.enquiries - a.enquiries)
    .slice(0, 3);
  const agentHighlights = data.agents
    .filter((agent) => agent.role === 'agent')
    .map((agent) => ({
      agent,
      won: reportLeads.filter(
        (lead) =>
          lead.agentId === agent.id &&
          lead.status === 'Won' &&
          lead.closedAt?.startsWith(`${month.key}`),
      ).length,
      assigned: reportLeads.filter(
        (lead) => lead.agentId === agent.id && lead.dateReceived.startsWith(month.key),
      ).length,
    }));
  const fullReportLink =
    displayedKind === 'business'
      ? '/reports/business'
      : `/reports/agent/${reportAgentId ?? user.id}`;
  const delta = (current: number, previous: number) =>
    `${current - previous >= 0 ? '+' : ''}${(current - previous).toLocaleString('en-NG')}`;
  const rateDelta =
    metrics.contactRate === null || prior.contactRate === null
      ? 'Insufficient comparison data'
      : `${metrics.contactRate - prior.contactRate >= 0 ? '+' : ''}${Math.round(metrics.contactRate - prior.contactRate)} pts vs last month`;

  return (
    <div className="page email-previews-page">
      <header className="page-heading">
        <div>
          <p className="eyebrow">READ-ONLY TEMPLATES</p>
          <h1>Email previews</h1>
          <p className="muted">
            Preview the messages your team could receive when automation is connected.
          </p>
        </div>
      </header>
      <Card className="email-preview-controls">
        <div className="email-preview-tabs" role="tablist" aria-label="Email template">
          {allowedKinds.map((item) => (
            <button
              key={item}
              role="tab"
              aria-selected={displayedKind === item}
              className={displayedKind === item ? 'active' : ''}
              onClick={() => setKind(item)}
            >
              {item === 'daily'
                ? 'Daily follow-up reminder'
                : item === 'business'
                  ? 'Monthly business report'
                  : 'Monthly agent report'}
            </button>
          ))}
        </div>
        <div className="email-preview-options">
          <label className="report-compare">
            <input
              type="checkbox"
              checked={mobile}
              onChange={(event) => setMobile(event.target.checked)}
            />
            <span>Mobile width</span>
          </label>
          {displayedKind !== 'daily' && (
            <Select
              id="email-preview-month"
              name="month"
              label="Reporting month"
              value={monthKey}
              onChange={(event) => setMonthKey(event.target.value)}
            >
              {monthOptions.map((option) => (
                <option key={option.key} value={option.key}>
                  {option.label}
                </option>
              ))}
            </Select>
          )}
          {displayedKind === 'agent' && user.role === 'owner' && (
            <Select
              id="email-preview-agent"
              name="agent"
              label="Agent"
              value={agentId}
              onChange={(event) => setAgentId(event.target.value)}
            >
              {agents
                .filter((agent) => agent.role === 'agent')
                .map((agent) => (
                  <option key={agent.id} value={agent.id}>
                    {agent.name}
                  </option>
                ))}
            </Select>
          )}
        </div>
      </Card>
      <EmailFrame mobile={mobile}>
        {displayedKind === 'daily' ? (
          <>
            <p className="email-eyebrow">DAILY FOLLOW-UP REMINDER</p>
            <h2>Good morning, {user.name.split(' ')[0]}</h2>
            <p>Here are the conversations that need your attention today.</p>
            <div className="email-kpi-row">
              <div>
                <b>{dailyLeads.filter((lead) => followUpState(lead) === 'due-today').length}</b>
                <span>Due today</span>
              </div>
              <div>
                <b>{dailyLeads.filter((lead) => followUpState(lead) === 'overdue').length}</b>
                <span>Overdue</span>
              </div>
            </div>
            {dailyLeads.length ? (
              dailyLeads.map((lead) => (
                <section className="email-lead-row" key={lead.id}>
                  <div>
                    <strong>{lead.name}</strong>
                    <span>{lead.property || 'Property not specified'}</span>
                  </div>
                  <div>
                    <a href={`tel:${lead.phone}`}>{lead.phone}</a>
                    <span>
                      Follow-up ·{' '}
                      {lead.nextFollowUpDate ? formatDate(lead.nextFollowUpDate) : 'Unscheduled'}
                    </span>
                  </div>
                </section>
              ))
            ) : (
              <p className="email-empty">You have no due or overdue follow-ups right now.</p>
            )}
            <Link className="email-primary-link" to="/followups">
              Open dashboard <ArrowUpRight size={16} />
            </Link>
          </>
        ) : (
          <>
            <p className="email-eyebrow">MONTHLY PERFORMANCE · {month.label.toUpperCase()}</p>
            <h2>
              {displayedKind === 'business'
                ? 'Your business at a glance'
                : `${selectedAgent.name} · performance summary`}
            </h2>
            <p>Based on leads received in {month.label}.</p>
            <div className="email-kpi-row">
              <div>
                <b>{metrics.leads}</b>
                <span>Leads received · {delta(metrics.leads, prior.leads)} vs last month</span>
              </div>
              <div>
                <b>{metrics.won ?? '–'}</b>
                <span>Won · {delta(metrics.won ?? 0, prior.won ?? 0)} vs last month</span>
              </div>
              <div>
                <b>{formatMoney(metrics.revenue, 'NGN')}</b>
                <span>
                  Revenue closed · {metrics.revenue - prior.revenue >= 0 ? '+' : ''}
                  {formatMoney(Math.abs(metrics.revenue - prior.revenue), 'NGN')} vs last month
                </span>
              </div>
              <div>
                <b>{metrics.contactRate === null ? '–' : `${Math.round(metrics.contactRate)}%`}</b>
                <span>Contact rate · {rateDelta}</span>
              </div>
            </div>
            <section className="email-block">
              <h3>Pipeline summary</h3>
              {metrics.stageCounts.map((stage) => (
                <div className="email-data-row" key={stage.stage}>
                  <span>{stage.stage}</span>
                  <strong>{stage.count}</strong>
                </div>
              ))}
            </section>
            <section className="email-block">
              <h3>Top lead sources</h3>
              {topSources.length ? (
                topSources.map((row) => (
                  <div className="email-data-row" key={row.source}>
                    <span>{row.source}</span>
                    <strong>
                      {row.enquiries} enquiries · {row.sales} won
                    </strong>
                  </div>
                ))
              ) : (
                <p>No source data recorded for this month.</p>
              )}
            </section>
            {displayedKind === 'business' && (
              <section className="email-block">
                <h3>Agent highlights</h3>
                {agentHighlights.map(({ agent, won, assigned }) => (
                  <div className="email-agent-row" key={agent.id}>
                    <Avatar name={agent.name} size="sm" />
                    <span>{agent.name}</span>
                    <strong>
                      {won} won · {assigned} assigned
                    </strong>
                  </div>
                ))}
              </section>
            )}
            <section className="email-block">
              <h3>
                {displayedKind === 'business'
                  ? 'Insights from your records'
                  : 'Practical improvement areas'}
              </h3>
              {insights.length ? (
                insights.map((insight) => (
                  <div className="email-insight" key={insight.title}>
                    <strong>{insight.title}</strong>
                    <p>{insight.action}</p>
                  </div>
                ))
              ) : (
                <p>There is not enough recorded data to generate insights for this period.</p>
              )}
            </section>
            <Link className="email-primary-link" to={fullReportLink}>
              View full report <ArrowUpRight size={16} />
            </Link>
          </>
        )}
      </EmailFrame>
    </div>
  );
}
