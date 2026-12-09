import { describe, expect, it } from 'vitest';
import type { Agent, Lead, LeadEvent } from '../types';
import { teamAgentMetrics } from './team';

const agents: Agent[] = [
  { id: 'owner', name: 'Tunde Bakare', avatar: 'TB', role: 'owner' },
  { id: 'amaka', name: 'Amaka Okafor', avatar: 'AO', role: 'agent' },
];
const lead = (id: string, status: Lead['status'], overrides: Partial<Lead> = {}): Lead => ({
  id,
  name: id,
  phone: '08000000000',
  source: 'WhatsApp',
  status,
  dateReceived: '2026-09-10T10:00:00.000Z',
  agentId: 'amaka',
  ...overrides,
});
const event = (
  id: string,
  leadId: string,
  type: LeadEvent['type'],
  meta?: LeadEvent['meta'],
): LeadEvent => ({
  id,
  leadId,
  type,
  at: '2026-09-12T10:00:00.000Z',
  agentId: 'amaka',
  meta,
});

describe('team agent metrics', () => {
  it('computes agent workload and reporting metrics from leads and events', () => {
    const leads = [
      lead('active', 'Interested', { nextFollowUpDate: '2026-10-02T10:00:00.000Z' }),
      lead('active-two', 'New', { nextFollowUpDate: '2026-10-03T10:00:00.000Z' }),
      lead('active-three', 'New', { nextFollowUpDate: '2026-10-04T10:00:00.000Z' }),
      lead('won', 'Won', { closedAt: '2026-10-05T10:00:00.000Z', saleValue: 25_000_000 }),
      lead('closed', 'Lost', { lostReason: 'Budget mismatch' }),
    ];
    const events = [
      event('created-active', 'active', 'lead_created'),
      event('interested-active', 'active', 'interested'),
      event('created-active-two', 'active-two', 'lead_created'),
      event('created-active-three', 'active-three', 'lead_created'),
      event('created-won', 'won', 'lead_created'),
      event('won-event', 'won', 'won'),
      event('scheduled', 'active', 'followup_scheduled', {
        scheduledFor: '2026-09-18T10:00:00.000Z',
      }),
      event('done', 'active', 'followup_completed', {
        scheduledFor: '2026-09-18T10:00:00.000Z',
      }),
      event('scheduled-two', 'active-two', 'followup_scheduled', {
        scheduledFor: '2026-09-19T10:00:00.000Z',
      }),
      event('done-two', 'active-two', 'followup_completed', {
        scheduledFor: '2026-09-19T10:00:00.000Z',
      }),
      event('scheduled-three', 'active-three', 'followup_scheduled', {
        scheduledFor: '2026-09-20T10:00:00.000Z',
      }),
      event('done-three', 'active-three', 'followup_completed', {
        scheduledFor: '2026-09-20T10:00:00.000Z',
      }),
    ];

    const result = teamAgentMetrics(leads, events, agents, new Date('2026-10-10T12:00:00.000Z'));

    expect(result.reportingMonth.key).toBe('2026-09');
    expect(result.agents).toHaveLength(1);
    expect(result.agents[0]).toMatchObject({
      id: 'amaka',
      activeLeads: 3,
      wonThisMonth: 1,
      followUpCompletionRate: 100,
      overdueCount: 3,
    });
    expect(result.agents[0].contactRate).toBe(40);
  });

  it('keeps missing report rates as null when the period has too little data', () => {
    const result = teamAgentMetrics(
      [lead('one', 'New')],
      [],
      agents,
      new Date('2026-10-10T12:00:00.000Z'),
    );

    expect(result.agents[0].contactRate).toBeNull();
    expect(result.agents[0].followUpCompletionRate).toBeNull();
  });
});
