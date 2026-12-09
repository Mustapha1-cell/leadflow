import { describe, expect, it } from 'vitest';
import type { Lead } from '../types';
import {
  countLeadsByAgent,
  followUpCounts,
  followUpState,
  metricDelta,
  overviewKpis,
  pipelineFunnel,
  revenueForMonth,
  selectFollowUps,
  sourceConversions,
  upcomingBucket,
  visibleLeads,
} from './selectors';

const today = new Date(2026, 9, 20, 12);
const lead = (overrides: Partial<Lead> = {}): Lead => ({
  id: 'lead-1',
  name: 'Amaka Okafor',
  phone: '+2348031000000',
  source: 'WhatsApp',
  status: 'New',
  dateReceived: today.toISOString(),
  agentId: 'amaka',
  ...overrides,
});

describe('followUpState', () => {
  it('identifies due-today, overdue, upcoming and unscheduled leads', () => {
    expect(
      followUpState(lead({ nextFollowUpDate: new Date(2026, 9, 20, 9).toISOString() }), today),
    ).toBe('due-today');
    expect(
      followUpState(lead({ nextFollowUpDate: new Date(2026, 9, 19, 9).toISOString() }), today),
    ).toBe('overdue');
    expect(
      followUpState(lead({ nextFollowUpDate: new Date(2026, 9, 21, 9).toISOString() }), today),
    ).toBe('upcoming');
    expect(followUpState(lead({ nextFollowUpDate: undefined }), today)).toBe('unscheduled');
  });

  it('excludes Won and Lost leads from follow-ups', () => {
    expect(followUpState(lead({ status: 'Won' }), today)).toBe('closed');
    expect(followUpState(lead({ status: 'Lost' }), today)).toBe('closed');
  });
});

describe('follow-up selectors', () => {
  it('excludes closed leads and orders overdue leads from oldest to newest', () => {
    const selected = selectFollowUps(
      [
        lead({ id: 'newer', nextFollowUpDate: new Date(2026, 9, 18).toISOString() }),
        lead({ id: 'older', nextFollowUpDate: new Date(2026, 9, 15).toISOString() }),
        lead({ id: 'closed', status: 'Won', nextFollowUpDate: new Date(2026, 9, 1).toISOString() }),
      ],
      'overdue',
      today,
    );
    expect(selected.map((item) => item.id)).toEqual(['older', 'newer']);
  });

  it('groups upcoming follow-ups by tomorrow, this week, and later', () => {
    expect(upcomingBucket(new Date(2026, 9, 21).toISOString(), today)).toBe('Tomorrow');
    expect(upcomingBucket(new Date(2026, 9, 22).toISOString(), today)).toBe('This week');
    expect(upcomingBucket(new Date(2026, 10, 1).toISOString(), today)).toBe('Later');
  });
});

describe('visibleLeads', () => {
  const leads = [lead(), lead({ id: 'lead-2', agentId: 'chidi' })];

  it('limits agents to leads assigned to them', () => {
    expect(visibleLeads(leads, 'amaka', false).map((item) => item.id)).toEqual(['lead-1']);
  });

  it('returns all leads to an owner', () => {
    expect(visibleLeads(leads, 'owner', true)).toHaveLength(2);
  });
});

describe('overview selectors', () => {
  it('calculates revenue, follow-up totals, and agent totals from records', () => {
    const sample = [
      lead({ nextFollowUpDate: today.toISOString() }),
      lead({ id: 'lead-2', nextFollowUpDate: new Date(2026, 9, 19).toISOString() }),
      lead({ id: 'lead-3', status: 'Won', saleValue: 50_000_000, closedAt: today.toISOString() }),
      lead({ id: 'lead-4', status: 'Lost', saleValue: 20_000_000, closedAt: today.toISOString() }),
    ];
    expect(followUpCounts(sample, today)).toEqual({ dueToday: 1, overdue: 1 });
    expect(revenueForMonth(sample, today)).toBe(50_000_000);
    expect(countLeadsByAgent(sample, 'amaka')).toBe(4);
    expect(revenueForMonth([], today)).toBe(0);
    expect(followUpCounts([], today)).toEqual({ dueToday: 0, overdue: 0 });
  });

  it('calculates monthly KPI values and role scope from the supplied leads', () => {
    const sample = [
      lead({ dateReceived: new Date(2026, 9, 2).toISOString(), status: 'Interested' }),
      lead({
        id: 'lead-2',
        agentId: 'chidi',
        dateReceived: new Date(2026, 8, 2).toISOString(),
        status: 'Won',
        closedAt: new Date(2026, 9, 4).toISOString(),
      }),
    ];
    const events = [
      {
        id: 'e1',
        leadId: 'lead-1',
        type: 'lead_created' as const,
        at: new Date(2026, 9, 2).toISOString(),
        agentId: 'amaka',
      },
      {
        id: 'e1-duplicate',
        leadId: 'lead-1',
        type: 'lead_created' as const,
        at: new Date(2026, 9, 3).toISOString(),
        agentId: 'amaka',
      },
      {
        id: 'e2',
        leadId: 'lead-1',
        type: 'interested' as const,
        at: new Date(2026, 9, 3).toISOString(),
        agentId: 'amaka',
      },
      {
        id: 'e3',
        leadId: 'lead-2',
        type: 'won' as const,
        at: new Date(2026, 9, 4).toISOString(),
        agentId: 'chidi',
      },
    ];
    const result = overviewKpis(
      visibleLeads(sample, 'amaka'),
      events.filter((event) => event.agentId === 'amaka'),
      today,
    );
    expect(result.find((item) => item.key === 'total')?.value).toBe(1);
    expect(result.find((item) => item.key === 'new')?.value).toBe(1);
    expect(result.find((item) => item.key === 'interested')?.value).toBe(1);
    expect(result.find((item) => item.key === 'won')?.value).toBe(0);
  });

  it('reports signed deltas and handles zero previous values', () => {
    expect(metricDelta(3, 2).improved).toBe(true);
    expect(metricDelta(1, 2, true).improved).toBe(true);
    expect(metricDelta(0, 0).percent).toBeNull();
    expect(metricDelta(2, 0).percent).toBeNull();
  });

  it('uses static helper copy for due and overdue KPI cards', () => {
    const items = overviewKpis(
      [
        lead({ nextFollowUpDate: today.toISOString() }),
        lead({ id: 'late', nextFollowUpDate: new Date(2026, 9, 19).toISOString() }),
      ],
      [],
      today,
    );
    expect(items.find((item) => item.key === 'due')).toMatchObject({
      delta: null,
      deltaLabel: 'Needs a call today',
    });
    expect(items.find((item) => item.key === 'overdue')).toMatchObject({
      delta: null,
      deltaLabel: 'Past their follow-up date',
    });
  });

  it('calculates funnel stage conversion without NaN when empty', () => {
    const event = {
      id: 'e1',
      leadId: 'lead-1',
      type: 'lead_created' as const,
      at: today.toISOString(),
      agentId: 'amaka',
    };
    expect(pipelineFunnel([lead()], [event])[0]).toMatchObject({
      status: 'New',
      count: 1,
      conversion: null,
    });
    expect(
      pipelineFunnel([], []).every(
        (stage) => (stage.count === 0 && stage.conversion === null) || stage.conversion === 0,
      ),
    ).toBe(true);
  });

  it('calculates source conversion and keeps empty sources safe', () => {
    const rows = sourceConversions([
      lead({ status: 'Won' }),
      lead({ id: 'lead-2', source: 'Referral' }),
    ]);
    expect(rows.find((row) => row.source === 'WhatsApp')).toMatchObject({
      count: 1,
      won: 1,
      conversion: 100,
    });
    expect(rows.find((row) => row.source === 'Walk-in')).toMatchObject({
      count: 0,
      conversion: null,
    });
    expect(sourceConversions([]).every((row) => row.conversion === null)).toBe(true);
  });
});
