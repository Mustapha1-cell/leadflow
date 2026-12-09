import { useCallback, useEffect, useMemo, useState } from 'react';
import { UsersRound } from 'lucide-react';
import { Link } from 'react-router-dom';
import { useCurrentUser } from '../../context/UserContext';
import { teamAgentMetrics } from '../../lib/team';
import { reportsService } from '../../services/reportsService';
import type { ReportDataset } from '../../services/reportsService';
import { Avatar, Button, Card, EmptyState, Skeleton } from '../ui';

function TeamLoading() {
  return (
    <div className="team-agent-grid" aria-label="Loading team performance">
      {Array.from({ length: 4 }, (_, index) => (
        <Skeleton key={index} height={230} />
      ))}
    </div>
  );
}

export function TeamPage() {
  const { user } = useCurrentUser();
  const [dataset, setDataset] = useState<ReportDataset>();
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [now] = useState(() => new Date());

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const result = await reportsService.load(user, { view: 'business' });
      if (!result.allowed) {
        setError('Team performance is available to the owner only.');
        return;
      }
      setDataset(result);
    } catch {
      setError('We could not load team performance. Try again.');
    } finally {
      setLoading(false);
    }
  }, [user]);

  useEffect(() => {
    const timer = window.setTimeout(() => void load(), 0);
    const refresh = () => void load();
    window.addEventListener('leadflow:changed', refresh);
    return () => {
      window.clearTimeout(timer);
      window.removeEventListener('leadflow:changed', refresh);
    };
  }, [load]);

  const metrics = useMemo(
    () =>
      dataset ? teamAgentMetrics(dataset.leads, dataset.events, dataset.agents, now) : undefined,
    [dataset, now],
  );
  const rate = (value: number | null) => (value === null ? '–' : `${Math.round(value)}%`);

  return (
    <div className="page team-page">
      <header className="page-heading">
        <div>
          <p className="eyebrow">TEAM PERFORMANCE</p>
          <h1>Team</h1>
          <p className="muted">
            Active workload and overdue follow-ups are live. Performance rates use the{' '}
            {metrics?.reportingMonth.label ?? 'last completed month'} reporting cohort.
          </p>
        </div>
      </header>

      {loading ? (
        <TeamLoading />
      ) : error ? (
        <Card className="team-state-card">
          <EmptyState
            icon={<UsersRound size={24} />}
            title="Team data unavailable"
            description={error}
          />
          <Button onClick={() => void load()}>Retry</Button>
        </Card>
      ) : metrics?.agents.length ? (
        <div className="team-agent-grid">
          {metrics.agents.map((agent) => (
            <Link
              key={agent.id}
              className="team-agent-link"
              to={`/reports/agent/${agent.id}`}
              aria-label={`Open ${agent.name}'s individual report`}
            >
              <Card className="team-agent-card">
                <div className="team-agent-heading">
                  <Avatar name={agent.name} />
                  <div>
                    <h2>{agent.name}</h2>
                    <span className="muted">Agent</span>
                  </div>
                  <span className="team-agent-open">View report</span>
                </div>
                <dl className="team-agent-metrics">
                  <div>
                    <dt>Active leads</dt>
                    <dd>{agent.activeLeads.toLocaleString('en-NG')}</dd>
                  </div>
                  <div>
                    <dt>Contact rate</dt>
                    <dd>{rate(agent.contactRate)}</dd>
                  </div>
                  <div>
                    <dt>Won this month</dt>
                    <dd>{agent.wonThisMonth.toLocaleString('en-NG')}</dd>
                  </div>
                  <div>
                    <dt>Follow-up completion</dt>
                    <dd>{rate(agent.followUpCompletionRate)}</dd>
                  </div>
                  <div className="team-overdue-metric">
                    <dt>Overdue follow-ups</dt>
                    <dd>{agent.overdueCount.toLocaleString('en-NG')}</dd>
                  </div>
                </dl>
              </Card>
            </Link>
          ))}
        </div>
      ) : (
        <Card className="team-state-card">
          <EmptyState
            icon={<UsersRound size={24} />}
            title="No agents to show yet"
            description="Agent performance will appear here when agents are added to the team."
          />
        </Card>
      )}
    </div>
  );
}
