import type { Agent, Lead, LeadEvent } from '../types';
import { followUpCounts } from './selectors';
import { calculateReport, reportMonth } from './reports';

export function teamAgentMetrics(
  leads: Lead[],
  events: LeadEvent[],
  agents: Agent[],
  now = new Date(),
) {
  const reportingMonth = reportMonth(now.getFullYear(), now.getMonth() - 1);
  const currentMonthStart = new Date(now.getFullYear(), now.getMonth(), 1).getTime();
  const nextMonthStart = new Date(now.getFullYear(), now.getMonth() + 1, 1).getTime();

  return {
    reportingMonth,
    agents: agents
      .filter((agent) => agent.role === 'agent')
      .map((agent) => {
        const agentLeads = leads.filter((lead) => lead.agentId === agent.id);
        const leadIds = new Set(agentLeads.map((lead) => lead.id));
        const agentEvents = events.filter((event) => leadIds.has(event.leadId));
        const report = calculateReport(agentLeads, agentEvents, reportingMonth);
        const followups = followUpCounts(agentLeads, now);
        const wonThisMonth = agentLeads.filter((lead) => {
          if (lead.status !== 'Won' || !lead.closedAt) return false;
          const closedAt = new Date(lead.closedAt).getTime();
          return closedAt >= currentMonthStart && closedAt < nextMonthStart;
        }).length;

        return {
          id: agent.id,
          name: agent.name,
          avatar: agent.avatar,
          activeLeads: agentLeads.filter((lead) => lead.status !== 'Won' && lead.status !== 'Lost')
            .length,
          contactRate: report.contactRate,
          wonThisMonth,
          followUpCompletionRate: report.followUpCompletionRate,
          overdueCount: followups.overdue,
        };
      }),
  };
}
