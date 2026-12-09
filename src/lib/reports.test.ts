import { describe, expect, it } from 'vitest';
import type { Agent, Lead, LeadEvent } from '../types';
import { buildAgentRows, calculateReport, reportInsights, reportMonth } from './reports';

const month = reportMonth(2026, 8);
const lead = (id: string, overrides: Partial<Lead> = {}): Lead => ({
  id,
  name: id,
  phone: '08000000000',
  source: 'WhatsApp',
  status: 'New',
  dateReceived: '2026-09-10T10:00:00.000Z',
  agentId: 'amaka',
  ...overrides,
});
const event = (
  id: string,
  leadId: string,
  type: LeadEvent['type'],
  at = '2026-09-12T10:00:00.000Z',
  meta?: LeadEvent['meta'],
): LeadEvent => ({
  id,
  leadId,
  type,
  at,
  agentId: 'amaka',
  meta,
});

describe('monthly report calculations', () => {
  it('uses received-month cohort and includes stages reached later', () => {
    const leads = [
      lead('one', { status: 'Interested' }),
      lead('two', { status: 'Meeting Booked' }),
      lead('three', { status: 'Won', saleValue: 45_000_000, closedAt: '2026-10-02T12:00:00.000Z' }),
      lead('outside', {
        dateReceived: '2026-10-01T00:00:00.000Z',
        status: 'Won',
        saleValue: 90_000_000,
        closedAt: '2026-09-15T00:00:00.000Z',
      }),
    ];
    const events = [
      event('interested-one', 'one', 'interested', '2026-10-01T00:00:00.000Z'),
      event('meeting-two', 'two', 'meeting_booked', '2026-10-02T00:00:00.000Z'),
      event('won-three', 'three', 'won', '2026-10-02T12:00:00.000Z'),
    ];
    const result = calculateReport(leads, events, month);

    expect(result.leads).toBe(3);
    expect(result.contactRate).toBe(100);
    expect(result.interestedRate).toBe(100);
    expect(result.meetingRate).toBeCloseTo((100 / 3) * 2);
    expect(result.won).toBe(1);
    expect(result.revenue).toBe(90_000_000);
    expect(result.stageCounts.map((stage) => stage.count)).toEqual([3, 3, 2, 1]);
  });

  it('calculates follow-up due/completed and closes without NaN for empty periods', () => {
    const leads = [lead('one'), lead('two'), lead('three')];
    const events = [
      event('scheduled-1', 'one', 'followup_scheduled', '2026-08-31T00:00:00.000Z', {
        scheduledFor: '2026-09-11T00:00:00.000Z',
      }),
      event('scheduled-2', 'two', 'followup_scheduled', '2026-08-31T00:00:00.000Z', {
        scheduledFor: '2026-09-12T00:00:00.000Z',
      }),
      event('scheduled-3', 'three', 'followup_scheduled', '2026-08-31T00:00:00.000Z', {
        scheduledFor: '2026-09-13T00:00:00.000Z',
      }),
      event('complete-1', 'one', 'followup_outcome', '2026-09-11T10:00:00.000Z', {
        outcome: 'reached',
        scheduledFor: '2026-09-11T00:00:00.000Z',
      }),
    ];
    const result = calculateReport(leads, events, month);
    expect(result.followUpsDue).toBe(3);
    expect(result.followUpsCompleted).toBe(1);
    expect(result.followUpsOutstanding).toBe(2);
    expect(result.followUpCompletionRate).toBeCloseTo(100 / 3);
    const empty = calculateReport([], [], month);
    expect(empty.contactRate).toBeNull();
    expect(empty.conversionRate).toBeNull();
    expect(empty.followUpsDue).toBeNull();
    expect(empty.sourceRows.every((row) => row.conversionRate === null)).toBe(true);
    expect(JSON.stringify(empty)).not.toContain('NaN');
  });

  it('counts one lead once at each stage and produces only data-backed insights', () => {
    const leads = [
      lead('one', {
        status: 'Won',
        saleValue: 50_000_000,
        closedAt: '2026-09-20T00:00:00.000Z',
        lostReason: undefined,
      }),
      lead('two', { status: 'Lost', lostReason: 'Budget mismatch: asked to call later' }),
      lead('three', { source: 'WhatsApp', status: 'Interested' }),
    ];
    const events = [
      event('one-interested', 'one', 'interested'),
      event('one-meeting', 'one', 'meeting_booked'),
      event('one-won', 'one', 'won'),
      event('one-won-repeat', 'one', 'won'),
      event('two-lost', 'two', 'lost'),
    ];
    const result = calculateReport(leads, events, month);
    expect(result.won).toBe(1);
    expect(result.sourceRows.find((row) => row.source === 'WhatsApp')?.sales).toBe(1);
    expect(result.sourceRows.find((row) => row.source === 'WhatsApp')?.conversionRate).toBeCloseTo(
      100 / 3,
    );
    expect(result.lostReasons).toEqual([{ reason: 'Budget mismatch', count: 1 }]);
    const insights = reportInsights(result);
    expect(insights.some((item) => item.title.includes('Budget mismatch'))).toBe(true);
    expect(insights.some((item) => item.title.includes('caused'))).toBe(false);
  });

  it('reconciles business funnel and KPI totals with the sum of handler rows', () => {
    const leads = [
      lead('a', { status: 'Won', saleValue: 30_000_000, closedAt: '2026-09-20T00:00:00.000Z' }),
      lead('b', { agentId: 'chidi', status: 'Interested', source: 'Instagram' }),
      lead('c', { agentId: 'chidi', status: 'Meeting Booked', source: 'Referral' }),
      lead('d', { agentId: 'owner', status: 'Lost', lostReason: 'Timeline postponed' }),
    ];
    const events = [
      event('a-interest', 'a', 'interested'),
      event('a-meeting', 'a', 'meeting_booked'),
      event('a-won', 'a', 'won'),
      { ...event('b-interest', 'b', 'interested'), agentId: 'chidi' },
      { ...event('c-meeting', 'c', 'meeting_booked'), agentId: 'chidi' },
    ];
    const agents: Agent[] = [
      { id: 'owner', name: 'Tunde', avatar: 'TB', role: 'owner' },
      { id: 'amaka', name: 'Amaka', avatar: 'AO', role: 'agent' },
      { id: 'chidi', name: 'Chidi', avatar: 'CE', role: 'agent' },
    ];
    const business = calculateReport(leads, events, month);
    const rows = buildAgentRows(leads, events, agents, month);
    expect(rows.reduce((sum, row) => sum + row.leads, 0)).toBe(business.leads);
    expect(rows.reduce((sum, row) => sum + (row.won ?? 0), 0)).toBe(business.won);
    expect(rows.reduce((sum, row) => sum + (row.interested ?? 0), 0)).toBe(business.interested);
    expect(rows.reduce((sum, row) => sum + (row.meetings ?? 0), 0)).toBe(business.meetings);
  });
});
