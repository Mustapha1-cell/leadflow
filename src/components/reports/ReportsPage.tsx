import { useCallback, useEffect, useMemo, useState } from 'react';
import { ArrowDown, ArrowUp, Download, HelpCircle, RotateCw, TrendingUp } from 'lucide-react';
import { Link, useLocation, useNavigate, useParams } from 'react-router-dom';
import { useCurrentUser } from '../../context/UserContext';
import { formatCompactMoney } from '../../lib/currency';
import {
  buildAgentRows,
  calculateReport,
  reportInsights,
  reportMonth,
  reportMonthOptions,
  type ReportMetrics,
  type ReportMonth,
} from '../../lib/reports';
import { reportsService, type ReportDataset } from '../../services/reportsService';
import { Avatar, Badge, Button, Card, EmptyState, ProgressBar, Select, Skeleton } from '../ui';
import { BottomSheet } from '../ui/BottomSheet';

type ReportView = 'business' | 'individual';
type SortKey = 'leads' | 'contactRate' | 'conversionRate' | 'followUpCompletionRate';
const currentMonth = () => reportMonth(new Date().getFullYear(), new Date().getMonth());
const initialMonth = () => reportMonthOptions(new Date())[1];
const formatRate = (value: number | null) => (value === null ? '–' : `${Math.round(value)}%`);
const formatCount = (value: number | null) =>
  value === null ? '–' : value.toLocaleString('en-NG');
const shortMonth = (month: ReportMonth) => month.label;
const previousMonth = (month: ReportMonth) => reportMonth(month.year, month.month - 1);
const emptyMetrics = (month: ReportMonth) => calculateReport([], [], month);

function Delta({
  current,
  previous,
  suffix = '',
  enabled,
  formatChange,
}: {
  current: number | null;
  previous: number | null;
  suffix?: string;
  enabled: boolean;
  formatChange?: (value: number) => string;
}) {
  if (!enabled) return null;
  if (current === null || previous === null)
    return <small className="report-delta">Insufficient comparison data</small>;
  const difference = current - previous;
  const positive = difference > 0;
  const negative = difference < 0;
  return (
    <small className={`report-delta ${positive ? 'positive' : negative ? 'negative' : ''}`}>
      {positive ? <ArrowUp size={13} /> : negative ? <ArrowDown size={13} /> : null}
      {formatChange
        ? `${positive ? '+' : ''}${formatChange(difference)}`
        : `${difference > 0 ? '+' : ''}${Number.isInteger(difference) ? difference : difference.toFixed(1)}${suffix}`}{' '}
      vs previous month
    </small>
  );
}

function SummaryMetric({
  label,
  value,
  compact,
  current,
  previous,
  suffix = '',
  compare,
  formatChange,
}: {
  label: string;
  value: string;
  compact?: string;
  current: number | null;
  previous: number | null;
  suffix?: string;
  compare: boolean;
  formatChange?: (value: number) => string;
}) {
  return (
    <Card className="report-summary-metric">
      <span className="muted">{label}</span>
      <strong
        title={value === '–' ? 'Not enough eligible records to calculate this metric.' : undefined}
      >
        {value}
      </strong>
      {compact && <small className="report-compact">{compact}</small>}
      <Delta
        current={current}
        previous={previous}
        suffix={suffix}
        enabled={compare}
        formatChange={formatChange}
      />
    </Card>
  );
}

function metricValue(value: number | null, formatter = formatRate) {
  return formatter(value);
}

function DefinitionsSheet({ onClose }: { onClose: () => void }) {
  const items = [
    [
      'Cohort rule',
      'Denominators use eligible leads received in the selected month. Later stage changes still count toward that original cohort.',
    ],
    [
      'Contact rate',
      'Unique cohort leads that reached Interested, Meeting Booked, or Won ÷ eligible leads received.',
    ],
    [
      'Interested rate',
      'Unique cohort leads that reached Interested or later ÷ eligible leads received.',
    ],
    [
      'Meeting booking rate',
      'Unique cohort leads that reached Meeting Booked or Won ÷ eligible leads received.',
    ],
    ['Lead-to-sale conversion', 'Unique cohort leads Won ÷ eligible leads received.'],
    [
      'Follow-up completion',
      'Unique completed follow-ups (Log outcome or Mark done) whose scheduled date is in the month ÷ scheduled follow-ups due in the month. A reschedule recorded by the original due date replaces that schedule. The demo has no backend task ledger.',
    ],
    [
      'Lead-source conversion',
      'Won leads in the cohort for that source ÷ eligible cohort leads for that source.',
    ],
    [
      'Average time to close',
      'Average elapsed days from cohort lead creation to its recorded Won closing date.',
    ],
    [
      'Revenue',
      'Sum of recorded sale values for Won leads whose closing date falls in the selected month.',
    ],
    [
      'Insufficient data',
      'Rates with fewer than 3 eligible records show a dash. Zero denominators also show a dash.',
    ],
  ];
  return (
    <BottomSheet title="Report definitions" onClose={onClose}>
      <div className="report-definitions">
        {items.map(([title, description]) => (
          <section key={title}>
            <h3>{title}</h3>
            <p className="muted">{description}</p>
          </section>
        ))}
      </div>
    </BottomSheet>
  );
}

function ReportSections({
  metrics,
  previous,
  leads,
  events,
  agents,
  isBusiness,
  month,
}: {
  metrics: ReportMetrics;
  previous: ReportMetrics;
  leads: ReportDataset['leads'];
  events: ReportDataset['events'];
  agents: ReportDataset['agents'];
  isBusiness: boolean;
  month: ReportMonth;
}) {
  const [sortKey, setSortKey] = useState<SortKey>('leads');
  const [sortAscending, setSortAscending] = useState(false);
  const rows = useMemo(() => {
    const results = buildAgentRows(leads, events, agents, month);
    return results.sort((a, b) => {
      const valueA = a[sortKey] ?? -1;
      const valueB = b[sortKey] ?? -1;
      return (Number(valueA) - Number(valueB)) * (sortAscending ? 1 : -1);
    });
  }, [agents, events, leads, month, sortAscending, sortKey]);
  const insights = reportInsights(metrics, previous);
  const maxSourceCount = Math.max(1, ...metrics.sourceRows.map((row) => row.enquiries));
  const changeSort = (key: SortKey) => {
    if (key === sortKey) setSortAscending((value) => !value);
    else {
      setSortKey(key);
      setSortAscending(false);
    }
  };

  return (
    <div className="report-sections">
      <Card className="report-section">
        <div className="report-section-title">
          <div>
            <p className="eyebrow">PIPELINE</p>
            <h2>Sales funnel</h2>
          </div>
          <span className="muted">Leads may skip stages</span>
        </div>
        <ol className="report-funnel">
          {metrics.stageCounts.map((stage, index) => (
            <li key={stage.stage}>
              <span className="report-stage-number">{index + 1}</span>
              <span className="report-stage-label">{stage.stage}</span>
              <strong>{stage.count.toLocaleString('en-NG')}</strong>
              {index > 0 && (
                <small>
                  {stage.conversion === null ? '–' : `${Math.round(stage.conversion)}%`} from prior
                  stage
                </small>
              )}
              <i
                style={{
                  width: `${metrics.leads ? Math.max(4, (stage.count / metrics.leads) * 100) : 0}%`,
                }}
              />
            </li>
          ))}
        </ol>
        <div className="report-cohort-rates" aria-label="Conversion rates from this cohort">
          <div>
            <span>Interested · of cohort</span>
            <strong title="Unique cohort leads reaching Interested or later divided by eligible leads received.">
              {formatRate(metrics.interestedRate)}
            </strong>
          </div>
          <div>
            <span>Meeting booked · of cohort</span>
            <strong title="Unique cohort leads reaching Meeting Booked or Won divided by eligible leads received.">
              {formatRate(metrics.meetingRate)}
            </strong>
          </div>
        </div>
      </Card>

      <Card className="report-section">
        <div className="report-section-title">
          <div>
            <p className="eyebrow">FOLLOW-UP</p>
            <h2>Follow-up performance</h2>
          </div>
        </div>
        <div className="report-followup-counts">
          <div>
            <span>Due in period</span>
            <strong>{formatCount(metrics.followUpsDue)}</strong>
          </div>
          <div>
            <span>Completed</span>
            <strong>{formatCount(metrics.followUpsCompleted)}</strong>
          </div>
          <div>
            <span>Outstanding</span>
            <strong>{formatCount(metrics.followUpsOutstanding)}</strong>
          </div>
        </div>
        {metrics.followUpCompletionRate === null ? (
          <p className="muted report-explainer">
            – · Fewer than 3 follow-ups are available as a denominator for this period.
          </p>
        ) : (
          <ProgressBar label="Completion rate" value={metrics.followUpCompletionRate} />
        )}
      </Card>

      <Card className="report-section report-sources">
        <div className="report-section-title">
          <div>
            <p className="eyebrow">ACQUISITION</p>
            <h2>Lead-source analysis</h2>
          </div>
        </div>
        <div className="report-source-bars">
          {metrics.sourceRows
            .filter((row) => row.enquiries > 0)
            .map((row) => (
              <div className="report-source-row" key={row.source}>
                <span>{row.source}</span>
                <div className="report-source-track">
                  <i style={{ width: `${(row.enquiries / maxSourceCount) * 100}%` }} />
                </div>
                <strong>{row.enquiries}</strong>
              </div>
            ))}
          {!metrics.sourceRows.some((row) => row.enquiries > 0) && (
            <p className="muted">No source data for this cohort.</p>
          )}
        </div>
        <div className="report-table-scroll">
          <table className="report-table">
            <thead>
              <tr>
                <th>Source</th>
                <th>Enquiries</th>
                <th>Sales</th>
                <th>Conversion</th>
              </tr>
            </thead>
            <tbody>
              {metrics.sourceRows
                .filter((row) => row.enquiries > 0)
                .map((row) => (
                  <tr key={row.source}>
                    <td>{row.source}</td>
                    <td>{row.enquiries}</td>
                    <td>{row.sales}</td>
                    <td>{formatRate(row.conversionRate)}</td>
                  </tr>
                ))}
            </tbody>
          </table>
        </div>
      </Card>

      <Card className="report-section">
        <div className="report-section-title">
          <div>
            <p className="eyebrow">OUTCOMES</p>
            <h2>Sales and losses</h2>
          </div>
        </div>
        <div className="report-outcomes-grid">
          <div>
            <span>Won</span>
            <strong>{formatCount(metrics.won)}</strong>
          </div>
          <div>
            <span>Lost</span>
            <strong>{metrics.lost}</strong>
          </div>
          <div>
            <span>Average time to close</span>
            <strong>
              {metrics.averageDaysToClose === null
                ? '–'
                : `${Math.round(metrics.averageDaysToClose)} days`}
            </strong>
          </div>
          <div>
            <span>Revenue closed in period</span>
            <strong>{formatCompactMoney(metrics.revenue, 'NGN')}</strong>
          </div>
        </div>
        {metrics.lostReasons.length > 0 && (
          <div className="report-lost-reasons">
            <h3>Recorded lost reasons</h3>
            {metrics.lostReasons.map((reason) => (
              <div key={reason.reason}>
                <span>{reason.reason}</span>
                <strong>{reason.count}</strong>
              </div>
            ))}
          </div>
        )}
      </Card>

      {isBusiness && (
        <Card className="report-section report-agent-table">
          <div className="report-section-title">
            <div>
              <p className="eyebrow">TEAM</p>
              <h2>Agent comparison</h2>
            </div>
            <Badge variant="neutral">Owner only</Badge>
          </div>
          <div className="report-table-scroll">
            <table className="report-table">
              <thead>
                <tr>
                  <th>Handler</th>
                  {(
                    [
                      ['leads', 'Leads'],
                      ['contactRate', 'Contact rate'],
                      ['conversionRate', 'Conversion'],
                      ['followUpCompletionRate', 'Follow-up'],
                    ] as [SortKey, string][]
                  ).map(([key, label]) => (
                    <th key={key}>
                      <button className="report-sort" onClick={() => changeSort(key)}>
                        {label}
                        {sortKey === key ? (sortAscending ? ' ↑' : ' ↓') : ''}
                      </button>
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {rows.map((row) => (
                  <tr key={row.id}>
                    <td>
                      <span className="report-agent-cell">
                        <Avatar name={row.name} size="sm" />
                        {row.name}
                      </span>
                    </td>
                    <td>{row.leads}</td>
                    <td>{formatRate(row.contactRate)}</td>
                    <td>{formatRate(row.conversionRate)}</td>
                    <td>{formatRate(row.followUpCompletionRate)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>
      )}

      <Card className="report-section">
        <div className="report-section-title">
          <div>
            <p className="eyebrow">NEXT STEPS</p>
            <h2>{isBusiness ? 'Insights' : 'Improvement areas'}</h2>
          </div>
          <TrendingUp size={18} aria-hidden="true" />
        </div>
        {insights.length ? (
          <ul className="report-insights">
            {insights.map((item) => (
              <li key={item.title}>
                <strong>{item.title}</strong>
                <p className="muted">Suggested action: {item.action}</p>
              </li>
            ))}
          </ul>
        ) : (
          <p className="muted">There is not enough recorded data to generate an observation yet.</p>
        )}
      </Card>
    </div>
  );
}

export function ReportsPage({ onBlocked }: { onBlocked: () => void }) {
  const { user, agents } = useCurrentUser();
  const { agentId: pathAgentId } = useParams();
  const location = useLocation();
  const navigate = useNavigate();
  const owner = user.role === 'owner';
  const routeView: ReportView = location.pathname.endsWith('/business')
    ? 'business'
    : pathAgentId
      ? 'individual'
      : owner
        ? 'business'
        : 'individual';
  const routeAgentId = pathAgentId;
  const [view, setView] = useState<ReportView>(routeView);
  const [agentFilter, setAgentFilter] = useState(routeAgentId ?? user.id);
  const [monthKey, setMonthKey] = useState(() => initialMonth().key);
  const [compare, setCompare] = useState(true);
  const [definitionsOpen, setDefinitionsOpen] = useState(false);
  const [snapshot, setSnapshot] = useState<ReportDataset>();
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const monthOptions = useMemo(() => reportMonthOptions(new Date()), []);
  const selectedMonth = monthOptions.find((month) => month.key === monthKey) ?? initialMonth();

  const load = useCallback(
    async (showLoading = true) => {
      if (showLoading) setLoading(true);
      setError('');
      try {
        const dataset = await reportsService.load(user, {
          view: routeView,
          agentId: routeAgentId,
        });
        if (!dataset.allowed) {
          onBlocked();
          navigate('/reports', { replace: true });
          return;
        }
        setSnapshot(dataset);
      } catch {
        setError('We could not load this report. Try again.');
      } finally {
        setLoading(false);
      }
    },
    [navigate, onBlocked, routeAgentId, routeView, user],
  );

  useEffect(() => {
    const timer = window.setTimeout(() => void load(), 0);
    return () => window.clearTimeout(timer);
  }, [load]);
  useEffect(() => {
    const refresh = () => void load(false);
    window.addEventListener('leadflow:changed', refresh);
    return () => window.removeEventListener('leadflow:changed', refresh);
  }, [load]);
  useEffect(() => {
    const timer = window.setTimeout(() => {
      if (!owner) {
        setView('individual');
        setAgentFilter(user.id);
        return;
      }
      setView(routeView);
      setAgentFilter(routeAgentId ?? user.id);
    }, 0);
    return () => window.clearTimeout(timer);
  }, [owner, routeAgentId, routeView, user.id]);

  const current = currentMonth();
  const isInProgress = selectedMonth.key === current.key;
  const effectiveView = owner ? view : 'individual';
  const effectiveAgentId =
    effectiveView === 'individual' ? (owner ? agentFilter : user.id) : undefined;
  const scopedLeads = useMemo(() => {
    const source = snapshot?.leads ?? [];
    return effectiveView === 'business'
      ? source
      : source.filter((lead) => lead.agentId === effectiveAgentId);
  }, [effectiveAgentId, effectiveView, snapshot?.leads]);
  const scopedEvents = useMemo(() => {
    const ids = new Set(scopedLeads.map((lead) => lead.id));
    return (snapshot?.events ?? []).filter((event) => ids.has(event.leadId));
  }, [scopedLeads, snapshot?.events]);
  const metrics = useMemo(
    () => calculateReport(scopedLeads, scopedEvents, selectedMonth),
    [scopedEvents, scopedLeads, selectedMonth],
  );
  const priorMonth = previousMonth(selectedMonth);
  const priorMetrics = useMemo(
    () =>
      compare ? calculateReport(scopedLeads, scopedEvents, priorMonth) : emptyMetrics(priorMonth),
    [compare, priorMonth, scopedEvents, scopedLeads],
  );
  const history = monthOptions
    .filter((month) => month.key !== selectedMonth.key && month.key <= selectedMonth.key)
    .slice(0, 5);
  const historyRows = useMemo(
    () =>
      history.map((month) => ({
        month,
        report: calculateReport(scopedLeads, scopedEvents, month),
      })),
    [history, scopedEvents, scopedLeads],
  );
  const selectedAgent = agents.find((agent) => agent.id === effectiveAgentId);
  const actualAgent = snapshot?.agents.find((agent) => agent.id === effectiveAgentId);

  if (loading)
    return (
      <div className="page reports-page" aria-label="Loading reports">
        <Skeleton height={120} />
        <Skeleton height={92} />
        {Array.from({ length: 5 }, (_, index) => (
          <Skeleton key={index} height={170} />
        ))}
      </div>
    );
  if (error)
    return (
      <div className="page reports-page">
        <EmptyState icon={<RotateCw size={24} />} title="Reports unavailable" description={error} />
        <Button onClick={() => void load()}>Retry</Button>
      </div>
    );
  if (!snapshot) return null;

  const changeView = (nextView: ReportView) => {
    setView(nextView);
    if (nextView === 'business') navigate('/reports/business');
    else navigate(`/reports/agent/${agentFilter}`);
  };
  const changeAgent = (id: string) => {
    setAgentFilter(id);
    setView('individual');
    navigate(`/reports/agent/${id}`);
  };
  const reportMonthLabel = shortMonth(selectedMonth);
  const basis =
    effectiveView === 'business'
      ? 'business-wide'
      : `${selectedAgent?.name ?? actualAgent?.name ?? 'selected agent'}’s leads`;

  return (
    <div className="page reports-page">
      <header className="page-heading reports-heading">
        <div>
          <p className="eyebrow">PERFORMANCE</p>
          <h1>Reports</h1>
          <p className="muted">Measure how enquiries move through your pipeline.</p>
        </div>
        <div className="reports-heading-actions">
          <Link className="button secondary" to="/email-previews">
            Email previews
          </Link>
          <Button variant="secondary" disabled aria-label="Export or print report">
            <Download size={16} /> Export / Print
          </Button>
        </div>
      </header>

      <div className="reports-controls">
        <Select
          id="report-month"
          name="month"
          label="Reporting month"
          value={monthKey}
          onChange={(event) => setMonthKey(event.target.value)}
        >
          {monthOptions.map((month) => (
            <option key={month.key} value={month.key}>
              {month.label}
              {month.key === current.key ? ' · In progress' : ''}
            </option>
          ))}
        </Select>
        {owner && (
          <div className="report-view-control">
            <span>View</span>
            <div role="group" aria-label="Report view">
              <button
                className={view === 'business' ? 'active' : ''}
                aria-pressed={view === 'business'}
                onClick={() => changeView('business')}
              >
                Business
              </button>
              <button
                className={view === 'individual' ? 'active' : ''}
                aria-pressed={view === 'individual'}
                onClick={() => changeView('individual')}
              >
                Individual
              </button>
            </div>
          </div>
        )}
        {owner && view === 'individual' && (
          <Select
            id="report-agent"
            name="agent"
            label="Agent"
            value={agentFilter}
            onChange={(event) => changeAgent(event.target.value)}
          >
            <option value={user.id}>Owner (direct)</option>
            {agents
              .filter((agent) => agent.role === 'agent')
              .map((agent) => (
                <option key={agent.id} value={agent.id}>
                  {agent.name}
                </option>
              ))}
          </Select>
        )}
        <label className="report-compare">
          <input
            type="checkbox"
            checked={compare}
            onChange={(event) => setCompare(event.target.checked)}
          />
          <span>Compare with previous month</span>
        </label>
        <Button
          variant="ghost"
          className="report-definitions-button"
          onClick={() => setDefinitionsOpen(true)}
        >
          <HelpCircle size={16} /> Definitions
        </Button>
      </div>

      <p className="report-period-note">
        Based on leads received in {reportMonthLabel} ({basis}). Stage counts show leads from this
        cohort that reached the stage.{isInProgress && ' This month is in progress.'}
      </p>

      {metrics.leads < 3 && (
        <Card className="report-not-enough">
          <EmptyState
            icon={<TrendingUp size={22} />}
            title="Not enough data for this month"
            description={`This report needs at least 3 eligible leads received in ${reportMonthLabel} before rate comparisons are shown.`}
          />
        </Card>
      )}

      <section className="report-summary-section" aria-label="Performance summary">
        <div className="report-section-title">
          <div>
            <p className="eyebrow">PERFORMANCE SUMMARY</p>
            <h2>
              {reportMonthLabel}
              {isInProgress ? ' · In progress' : ''}
            </h2>
          </div>
          <Badge variant="neutral">
            {effectiveView === 'business' ? 'Business view' : 'Individual view'}
          </Badge>
        </div>
        <div className="report-summary-grid">
          <SummaryMetric
            label="Leads received"
            value={metrics.leads.toLocaleString('en-NG')}
            current={metrics.leads}
            previous={compare ? priorMetrics.leads : null}
            compare={compare}
          />
          <SummaryMetric
            label="Contact rate"
            value={metricValue(metrics.contactRate)}
            current={metrics.contactRate}
            previous={compare ? priorMetrics.contactRate : null}
            suffix=" pts"
            compare={compare}
          />
          <SummaryMetric
            label="Sales from cohort"
            value={metricValue(metrics.won, formatCount)}
            current={metrics.won}
            previous={compare ? priorMetrics.won : null}
            compare={compare}
          />
          <SummaryMetric
            label="Lead-to-sale conversion"
            value={metricValue(metrics.conversionRate)}
            current={metrics.conversionRate}
            previous={compare ? priorMetrics.conversionRate : null}
            suffix=" pts"
            compare={compare}
          />
          <SummaryMetric
            label="Revenue closed in period"
            value={formatCompactMoney(metrics.revenue, 'NGN')}
            current={metrics.revenue}
            previous={compare ? priorMetrics.revenue : null}
            compare={compare}
            formatChange={(value) => formatCompactMoney(value, 'NGN')}
          />
        </div>
      </section>

      <ReportSections
        metrics={metrics}
        previous={priorMetrics}
        leads={scopedLeads}
        events={scopedEvents}
        agents={owner ? agents : snapshot.agents}
        isBusiness={effectiveView === 'business'}
        month={selectedMonth}
      />

      <section className="report-history">
        <div className="report-section-title">
          <div>
            <p className="eyebrow">ARCHIVE</p>
            <h2>Report history</h2>
          </div>
        </div>
        <div className="report-history-list">
          {historyRows.map(({ month, report }) => (
            <button
              className="report-history-card"
              key={month.key}
              onClick={() => setMonthKey(month.key)}
            >
              <strong>{month.label}</strong>
              <span>{report.leads} leads</span>
              <span>{formatCount(report.won)} sales</span>
              <span className="report-history-money">
                <b>{formatCompactMoney(report.revenue, 'NGN')}</b>
              </span>
            </button>
          ))}
        </div>
      </section>
      {definitionsOpen && <DefinitionsSheet onClose={() => setDefinitionsOpen(false)} />}
    </div>
  );
}
