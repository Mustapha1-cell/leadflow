import type { Lead, LeadEvent, LeadStatus } from '../types';
import { dayStart } from './dates';
export type FollowUpState = 'due-today' | 'overdue' | 'upcoming' | 'unscheduled' | 'closed';
export type FollowUpGroup = Exclude<FollowUpState, 'closed'>;

export function followUpState(lead: Lead, now = new Date()): FollowUpState {
  if (lead.status === 'Won' || lead.status === 'Lost') return 'closed';
  if (!lead.nextFollowUpDate) return 'unscheduled';
  const date = dayStart(lead.nextFollowUpDate),
    today = dayStart(now);
  return date < today ? 'overdue' : date.getTime() === today.getTime() ? 'due-today' : 'upcoming';
}

export function selectFollowUps(leads: Lead[], group: FollowUpGroup, now = new Date()) {
  return leads
    .filter((lead) => followUpState(lead, now) === group)
    .sort((a, b) => (a.nextFollowUpDate ?? '').localeCompare(b.nextFollowUpDate ?? ''));
}

export type UpcomingBucket = 'Tomorrow' | 'This week' | 'Later';

export function upcomingBucket(value: string, now = new Date()): UpcomingBucket {
  const date = dayStart(value);
  const today = dayStart(now);
  const days = Math.round((date.getTime() - today.getTime()) / 86_400_000);
  if (days === 1) return 'Tomorrow';
  const daysUntilSunday = 6 - ((today.getDay() + 6) % 7);
  return days <= daysUntilSunday ? 'This week' : 'Later';
}
export function visibleLeads(leads: Lead[], agentId?: string, isOwner = false) {
  return isOwner ? leads : leads.filter((l) => l.agentId === agentId);
}
export function countByStatus(leads: Lead[]) {
  return leads.reduce<Record<string, number>>((counts, lead) => {
    counts[lead.status] = (counts[lead.status] ?? 0) + 1;
    return counts;
  }, {});
}

export function followUpCounts(leads: Lead[], now = new Date()) {
  return leads.reduce(
    (counts, lead) => {
      const state = followUpState(lead, now);
      if (state === 'due-today') counts.dueToday += 1;
      if (state === 'overdue') counts.overdue += 1;
      return counts;
    },
    { dueToday: 0, overdue: 0 },
  );
}

export function revenueForMonth(leads: Lead[], now = new Date()) {
  return leads.reduce((sum, lead) => {
    if (lead.status !== 'Won' || !lead.closedAt || !lead.saleValue) return sum;
    const closeDate = new Date(lead.closedAt);
    return closeDate.getFullYear() === now.getFullYear() && closeDate.getMonth() === now.getMonth()
      ? sum + lead.saleValue
      : sum;
  }, 0);
}

export function countLeadsByAgent(leads: Lead[], agentId: string) {
  return leads.filter((lead) => lead.agentId === agentId).length;
}

export type MetricDelta = {
  change: number;
  percent: number | null;
  direction: 'up' | 'down' | 'flat';
  improved: boolean;
};

export function metricDelta(current: number, previous: number, lowerIsBetter = false): MetricDelta {
  const change = current - previous;
  return {
    change,
    percent: previous === 0 ? null : (change / previous) * 100,
    direction: change > 0 ? 'up' : change < 0 ? 'down' : 'flat',
    improved: lowerIsBetter ? change < 0 : change > 0,
  };
}

const monthBounds = (date: Date) => ({
  start: new Date(date.getFullYear(), date.getMonth(), 1),
  end: new Date(date.getFullYear(), date.getMonth() + 1, 1),
});
const inRange = (value: string | undefined, start: Date, end: Date) => {
  if (!value) return false;
  const time = new Date(value).getTime();
  return time >= start.getTime() && time < end.getTime();
};
export function overviewKpis(leads: Lead[], events: LeadEvent[], now = new Date()) {
  const current = monthBounds(now);
  const previous = monthBounds(new Date(now.getFullYear(), now.getMonth() - 1, 1));
  const currentEvents = events.filter((event) => inRange(event.at, current.start, current.end));
  const previousEvents = events.filter((event) => inRange(event.at, previous.start, previous.end));
  const eventCount = (items: LeadEvent[], type: LeadEvent['type']) =>
    new Set(items.filter((event) => event.type === type).map((event) => event.leadId)).size;
  const due = leads.filter((lead) => followUpState(lead, now) === 'due-today').length;
  const overdue = leads.filter((lead) => followUpState(lead, now) === 'overdue').length;
  const received = (start: Date, end: Date) =>
    leads.filter((lead) => inRange(lead.dateReceived, start, end)).length;
  const currentReceived = received(current.start, current.end);
  const previousReceived = received(previous.start, previous.end);
  return [
    {
      key: 'total',
      label: 'Total leads',
      value: leads.length,
      delta: metricDelta(currentReceived, previousReceived),
      deltaLabel: 'new leads vs last month',
    },
    {
      key: 'new',
      label: 'New leads',
      value: eventCount(currentEvents, 'lead_created'),
      delta: metricDelta(
        eventCount(currentEvents, 'lead_created'),
        eventCount(previousEvents, 'lead_created'),
      ),
      deltaLabel: 'received vs last month',
    },
    {
      key: 'interested',
      label: 'Interested',
      value: countByStatus(leads).Interested ?? 0,
      delta: metricDelta(
        eventCount(currentEvents, 'interested'),
        eventCount(previousEvents, 'interested'),
      ),
      deltaLabel: 'became interested vs last month',
    },
    {
      key: 'meetings',
      label: 'Meetings booked',
      value: countByStatus(leads)['Meeting Booked'] ?? 0,
      delta: metricDelta(
        eventCount(currentEvents, 'meeting_booked'),
        eventCount(previousEvents, 'meeting_booked'),
      ),
      deltaLabel: 'booked vs last month',
    },
    {
      key: 'won',
      label: 'Sales closed',
      value: countByStatus(leads).Won ?? 0,
      delta: metricDelta(eventCount(currentEvents, 'won'), eventCount(previousEvents, 'won')),
      deltaLabel: 'won vs last month',
    },
    {
      key: 'due',
      label: 'Follow-ups due today',
      value: due,
      delta: null,
      deltaLabel: 'Needs a call today',
    },
    {
      key: 'overdue',
      label: 'Overdue follow-ups',
      value: overdue,
      delta: null,
      deltaLabel: 'Past their follow-up date',
    },
  ];
}

const funnelStatuses: LeadStatus[] = ['New', 'Interested', 'Meeting Booked', 'Won'];
const funnelEventTypes: LeadEvent['type'][] = [
  'lead_created',
  'interested',
  'meeting_booked',
  'won',
];
export function pipelineFunnel(leads: Lead[], events: LeadEvent[]) {
  return funnelStatuses.map((status, index) => {
    const ids = new Set(
      index === 0
        ? leads.map((lead) => lead.id)
        : events
            .filter((event) => event.type === funnelEventTypes[index])
            .map((event) => event.leadId),
    );
    leads.filter((lead) => lead.status === status).forEach((lead) => ids.add(lead.id));
    const count = ids.size;
    const previousIds =
      index === 0
        ? null
        : new Set(
            events
              .filter((event) => event.type === funnelEventTypes[index - 1])
              .map((event) => event.leadId),
          );
    const denominator = index === 0 ? null : (previousIds?.size ?? 0);
    return { status, count, conversion: denominator ? (count / denominator) * 100 : null };
  });
}

export function sourceConversions(leads: Lead[]) {
  const sources = [
    'WhatsApp',
    'Instagram',
    'Phone call',
    'Referral',
    'Website',
    'Walk-in',
  ] as const;
  return sources.map((source) => {
    const matching = leads.filter((lead) => lead.source === source);
    const won = matching.filter((lead) => lead.status === 'Won').length;
    return {
      source,
      count: matching.length,
      won,
      conversion: matching.length ? (won / matching.length) * 100 : null,
    };
  });
}

export function weeklyTrend(leads: Lead[], events: LeadEvent[], now = new Date()) {
  const monday = new Date(now);
  monday.setHours(0, 0, 0, 0);
  monday.setDate(monday.getDate() - ((monday.getDay() + 6) % 7));
  monday.setDate(monday.getDate() - 7 * 7);
  return Array.from({ length: 8 }, (_, index) => {
    const start = new Date(monday);
    start.setDate(start.getDate() + index * 7);
    const end = new Date(start);
    end.setDate(end.getDate() + 7);
    return {
      week: `${start.getDate()}/${start.getMonth() + 1}`,
      leads: leads.filter((lead) => inRange(lead.dateReceived, start, end)).length,
      sales: new Set(
        events
          .filter((event) => event.type === 'won' && inRange(event.at, start, end))
          .map((event) => event.leadId),
      ).size,
    };
  });
}
