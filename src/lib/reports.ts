import type { Agent, Lead, LeadEvent, LeadSource } from '../types';
import { LOST_REASONS } from './lostReasons';

export type ReportMonth = { year: number; month: number; key: string; label: string };
export type ReportMetrics = {
  leads: number;
  contacted: number | null;
  contactRate: number | null;
  interested: number | null;
  interestedRate: number | null;
  meetings: number | null;
  meetingRate: number | null;
  won: number | null;
  conversionRate: number | null;
  lost: number;
  revenue: number;
  averageDaysToClose: number | null;
  followUpsDue: number | null;
  followUpsCompleted: number | null;
  followUpsOutstanding: number | null;
  followUpCompletionRate: number | null;
  sourceRows: {
    source: LeadSource;
    enquiries: number;
    sales: number;
    conversionRate: number | null;
  }[];
  lostReasons: { reason: string; count: number }[];
  stageCounts: {
    stage: 'New' | 'Interested' | 'Meeting Booked' | 'Won';
    count: number;
    conversion: number | null;
  }[];
  cohortLeadIds: string[];
};

export const REPORT_SOURCES: LeadSource[] = [
  'WhatsApp',
  'Instagram',
  'Phone call',
  'Referral',
  'Website',
  'Walk-in',
];

const monthBounds = (month: ReportMonth) => ({
  start: new Date(month.year, month.month, 1).getTime(),
  end: new Date(month.year, month.month + 1, 1).getTime(),
});
const isInMonth = (value: string | undefined, month: ReportMonth) => {
  if (!value) return false;
  const timestamp = new Date(value).getTime();
  const bounds = monthBounds(month);
  return Number.isFinite(timestamp) && timestamp >= bounds.start && timestamp < bounds.end;
};
const uniqueEventLeads = (events: LeadEvent[], type: LeadEvent['type']) =>
  new Set(events.filter((event) => event.type === type).map((event) => event.leadId));
const percent = (numerator: number, denominator: number) =>
  denominator >= 3 ? (numerator / denominator) * 100 : null;

export function reportMonth(year: number, month: number): ReportMonth {
  const date = new Date(year, month, 1);
  return {
    year: date.getFullYear(),
    month: date.getMonth(),
    key: `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`,
    label: new Intl.DateTimeFormat('en-NG', { month: 'long', year: 'numeric' }).format(date),
  };
}

export function reportMonthOptions(now = new Date(), count = 12) {
  const current = reportMonth(now.getFullYear(), now.getMonth());
  return Array.from({ length: count }, (_, index) =>
    reportMonth(current.year, current.month - index),
  );
}

function reachedStageIds(cohort: Lead[], events: LeadEvent[], type: LeadEvent['type']) {
  const ids = uniqueEventLeads(events, type);
  for (const lead of cohort) {
    if (type === 'interested' && ['Interested', 'Meeting Booked', 'Won'].includes(lead.status))
      ids.add(lead.id);
    if (type === 'meeting_booked' && ['Meeting Booked', 'Won'].includes(lead.status))
      ids.add(lead.id);
    if (type === 'won' && lead.status === 'Won') ids.add(lead.id);
  }
  return ids;
}

function lostReasonLabel(value: string) {
  return value.split(':')[0].trim();
}

function followUpMetrics(events: LeadEvent[], month: ReportMonth) {
  const scheduled = events.filter(
    (event) =>
      event.type === 'followup_scheduled' &&
      isInMonth(String(event.meta?.scheduledFor ?? ''), month),
  );
  const dueItems = scheduled.filter((event) => {
    const date = String(event.meta?.scheduledFor ?? '');
    return !events.some(
      (candidate) =>
        candidate.type === 'followup_scheduled' &&
        candidate.leadId === event.leadId &&
        candidate.at > event.at &&
        candidate.meta?.replacesScheduledFor === date &&
        candidate.at.slice(0, 10) <= date.slice(0, 10),
    );
  });
  const dateKey = (leadId: string, date: string) =>
    `${leadId}:${new Date(date).toISOString().slice(0, 10)}`;
  const dueKeys = new Set(
    dueItems.map((event) => dateKey(event.leadId, String(event.meta?.scheduledFor ?? ''))),
  );
  const completedKeys = new Set(
    events
      .filter(
        (event) =>
          (event.type === 'followup_completed' || event.type === 'followup_outcome') &&
          isInMonth(String(event.meta?.scheduledFor ?? ''), month),
      )
      .map((event) => dateKey(event.leadId, String(event.meta?.scheduledFor ?? '')))
      .filter((key) => dueKeys.has(key)),
  );
  const due = dueKeys.size;
  const completed = completedKeys.size;
  return {
    due: due || null,
    completed: due ? Math.min(completed, due) : null,
    outstanding: due ? Math.max(0, due - Math.min(completed, due)) : null,
    rate: due ? percent(Math.min(completed, due), due) : null,
  };
}

export function calculateReport(
  leads: Lead[],
  events: LeadEvent[],
  month: ReportMonth,
): ReportMetrics {
  const cohort = leads.filter((lead) => isInMonth(lead.dateReceived, month));
  const leadIds = new Set(cohort.map((lead) => lead.id));
  const cohortEvents = events.filter((event) => leadIds.has(event.leadId));
  const interestedIds = reachedStageIds(cohort, cohortEvents, 'interested');
  const meetingIds = reachedStageIds(cohort, cohortEvents, 'meeting_booked');
  const wonIds = reachedStageIds(cohort, cohortEvents, 'won');
  const contactIds = new Set([...interestedIds, ...meetingIds, ...wonIds]);
  const wonLeads = cohort.filter((lead) => wonIds.has(lead.id));
  const closedInPeriod = leads.filter(
    (lead) => lead.status === 'Won' && isInMonth(lead.closedAt, month),
  );
  const lostReasons = new Map<string, number>();
  for (const lead of cohort) {
    if (lead.status !== 'Lost' || !lead.lostReason) continue;
    const reason = lostReasonLabel(lead.lostReason);
    lostReasons.set(reason, (lostReasons.get(reason) ?? 0) + 1);
  }
  const stageCounts = [
    { stage: 'New' as const, count: cohort.length, conversion: null },
    {
      stage: 'Interested' as const,
      count: interestedIds.size,
      conversion: percent(interestedIds.size, cohort.length),
    },
    {
      stage: 'Meeting Booked' as const,
      count: meetingIds.size,
      conversion: percent(meetingIds.size, interestedIds.size),
    },
    {
      stage: 'Won' as const,
      count: wonIds.size,
      conversion: percent(wonIds.size, meetingIds.size),
    },
  ];
  const sources = REPORT_SOURCES.map((source) => {
    const sourceLeads = cohort.filter((lead) => lead.source === source);
    const sales = sourceLeads.filter((lead) => wonIds.has(lead.id)).length;
    return {
      source,
      enquiries: sourceLeads.length,
      sales,
      conversionRate: percent(sales, sourceLeads.length),
    };
  });
  const followUps = followUpMetrics(events, month);
  const closeDurations = wonLeads
    .filter((lead) => lead.closedAt)
    .map(
      (lead) =>
        Math.max(0, new Date(lead.closedAt!).getTime() - new Date(lead.dateReceived).getTime()) /
        86_400_000,
    );
  return {
    leads: cohort.length,
    contacted: cohort.length ? contactIds.size : null,
    contactRate: percent(contactIds.size, cohort.length),
    interested: cohort.length ? interestedIds.size : null,
    interestedRate: percent(interestedIds.size, cohort.length),
    meetings: cohort.length ? meetingIds.size : null,
    meetingRate: percent(meetingIds.size, cohort.length),
    won: cohort.length ? wonIds.size : null,
    conversionRate: percent(wonIds.size, cohort.length),
    lost: cohort.filter((lead) => lead.status === 'Lost').length,
    revenue: closedInPeriod.reduce((sum, lead) => sum + (lead.saleValue ?? 0), 0),
    averageDaysToClose: closeDurations.length
      ? closeDurations.reduce((sum, value) => sum + value, 0) / closeDurations.length
      : null,
    followUpsDue: followUps.due,
    followUpsCompleted: followUps.completed,
    followUpsOutstanding: followUps.outstanding,
    followUpCompletionRate: followUps.rate,
    sourceRows: sources,
    lostReasons: [
      ...LOST_REASONS.map((reason) => ({ reason, count: lostReasons.get(reason) ?? 0 })),
      ...[...lostReasons]
        .filter(([reason]) => !LOST_REASONS.includes(reason as (typeof LOST_REASONS)[number]))
        .map(([reason, count]) => ({ reason, count })),
    ].filter((entry) => entry.count > 0),
    stageCounts,
    cohortLeadIds: cohort.map((lead) => lead.id),
  };
}

export function reportInsights(metrics: ReportMetrics, previous?: ReportMetrics) {
  const insights: { title: string; action: string }[] = [];
  const bestSource = [...metrics.sourceRows]
    .filter((row) => row.enquiries > 0 && row.conversionRate !== null)
    .sort((a, b) => (b.conversionRate ?? 0) - (a.conversionRate ?? 0))[0];
  if (bestSource) {
    insights.push({
      title: `${bestSource.source} led sources at ${Math.round(bestSource.conversionRate!)}% conversion.`,
      action: 'Review this source’s recent enquiries and keep its response process consistent.',
    });
  }
  if (
    previous?.followUpCompletionRate !== null &&
    previous?.followUpCompletionRate !== undefined &&
    metrics.followUpCompletionRate !== null
  ) {
    const difference = Math.round(metrics.followUpCompletionRate - previous.followUpCompletionRate);
    if (difference !== 0) {
      insights.push({
        title: `Follow-up completion ${difference < 0 ? 'fell' : 'rose'} by ${Math.abs(difference)} points versus the previous month.`,
        action:
          difference < 0
            ? 'Review the outstanding follow-up queue.'
            : 'Keep the current follow-up rhythm.',
      });
    }
  }
  if (metrics.lostReasons.length) {
    const commonReason = [...metrics.lostReasons].sort((a, b) => b.count - a.count)[0];
    insights.push({
      title: `${commonReason.reason} was recorded for ${commonReason.count} lost ${commonReason.count === 1 ? 'lead' : 'leads'}.`,
      action: 'Use this recorded reason to guide qualification conversations.',
    });
  }
  if (metrics.averageDaysToClose !== null) {
    insights.push({
      title: `Won leads in this cohort took an average of ${Math.round(metrics.averageDaysToClose)} days to close.`,
      action: 'Use this as a reference point when planning follow-up cadence.',
    });
  }
  if (metrics.leads > 0 && insights.length < 3) {
    insights.push({
      title: `${metrics.leads} leads were received in this period.`,
      action: 'Review the funnel and follow-up sections to choose the next action.',
    });
  }
  return insights.slice(0, 5);
}

export function buildAgentRows(
  leads: Lead[],
  events: LeadEvent[],
  agents: Agent[],
  month: ReportMonth,
) {
  return agents.map((agent) => {
    const agentLeads = leads.filter((lead) => lead.agentId === agent.id);
    const leadIds = new Set(agentLeads.map((lead) => lead.id));
    const report = calculateReport(
      agentLeads,
      events.filter((event) => leadIds.has(event.leadId)),
      month,
    );
    return {
      id: agent.id,
      name: agent.role === 'owner' ? 'Owner (direct)' : agent.name,
      ...report,
    };
  });
}
