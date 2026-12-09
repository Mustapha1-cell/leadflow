import { useEffect, useState } from 'react';
import { Bell, Clock3, RotateCw, UsersRound } from 'lucide-react';
import { useCurrentUser } from '../../context/UserContext';
import { countLeadsByAgent, followUpCounts } from '../../lib/selectors';
import { formatDate } from '../../lib/dates';
import { agentsService, eventsService, leadsService } from '../../services';
import type { Agent, Lead, LeadEvent } from '../../types';
import { Avatar } from '../ui/Avatar';
import { Card } from '../ui/Card';
import { Skeleton } from '../ui/Skeleton';

const labels: Record<LeadEvent['type'], string> = {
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

export function RightPanel() {
  const { user } = useCurrentUser();
  const [data, setData] = useState<{ leads: Lead[]; events: LeadEvent[]; agents: Agent[] }>();
  const [error, setError] = useState(false);
  const [retryKey, setRetryKey] = useState(0);
  useEffect(() => {
    let active = true;
    const refresh = () =>
      void Promise.all([leadsService.list(user), eventsService.list(), agentsService.list()])
        .then(([leads, events, agents]) => {
          if (active) {
            setData({
              leads,
              events: events.filter((event) => leads.some((lead) => lead.id === event.leadId)),
              agents,
            });
            setError(false);
          }
        })
        .catch(() => {
          if (active) setError(true);
        });
    refresh();
    window.addEventListener('leadflow:changed', refresh);
    return () => {
      active = false;
      window.removeEventListener('leadflow:changed', refresh);
    };
  }, [retryKey, user]);
  const { dueToday: due, overdue } = followUpCounts(data?.leads ?? []);
  const recent = [...(data?.events ?? [])].sort((a, b) => b.at.localeCompare(a.at)).slice(0, 7);
  return (
    <aside className="right-panel">
      <div className="panel-heading">
        <h2>
          <Bell size={16} /> Follow-up alerts
        </h2>
      </div>
      <Card>
        <div className="notification">
          <span className="notice-dot" />
          <span>
            <b>
              {due} due today · {overdue} overdue
            </b>
            <small>Open follow-ups across your visible leads</small>
          </span>
        </div>
      </Card>
      <div className="panel-heading activity-heading">
        <h2>
          <Clock3 size={16} /> Recent activity
        </h2>
      </div>
      <Card>
        {error ? (
          <div className="panel-empty" role="alert">
            <span>Recent activity is unavailable.</span>
            <button className="text-link" onClick={() => setRetryKey((key) => key + 1)}>
              <RotateCw size={14} /> Retry
            </button>
          </div>
        ) : !data ? (
          <div className="right-panel-loading" aria-label="Loading recent activity">
            <Skeleton height={46} />
            <Skeleton height={46} />
          </div>
        ) : recent.length ? (
          recent.map((event) => {
            const lead = data?.leads.find((item) => item.id === event.leadId);
            const agent = data?.agents.find((item) => item.id === event.agentId);
            return lead ? (
              <div className="activity-row" key={event.id}>
                <span className="activity-dot" />
                <div>
                  <p>
                    <b>{agent?.name.split(' ')[0] ?? 'Agent'}</b> {labels[event.type]}{' '}
                    <b>{lead.name}</b>
                    {typeof event.meta?.outcome === 'string' && ` · ${event.meta.outcome}`}
                  </p>
                  <small>{formatDate(event.at)}</small>
                </div>
              </div>
            ) : null;
          })
        ) : (
          <div className="panel-empty">
            <UsersRound size={19} />
            <span>No activity recorded yet</span>
          </div>
        )}
      </Card>
      {user.role === 'owner' && (
        <>
          <div className="panel-heading activity-heading">
            <h2>
              <UsersRound size={16} /> Team
            </h2>
          </div>
          <Card>
            {(data?.agents ?? [])
              .filter((agent) => agent.role === 'agent')
              .map((agent) => (
                <div className="team-row" key={agent.id}>
                  <Avatar name={agent.name} size="sm" />
                  <span>{agent.name}</span>
                  <b>{countLeadsByAgent(data?.leads ?? [], agent.id)}</b>
                </div>
              ))}
            <div className="team-row" key="owner-direct">
              <Avatar name={user.name} size="sm" />
              <span>Owner (direct)</span>
              <b>{countLeadsByAgent(data?.leads ?? [], user.id)}</b>
            </div>
          </Card>
        </>
      )}
    </aside>
  );
}
