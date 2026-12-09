// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { Lead } from '../types';

async function runWithTimers<T>(operation: Promise<T>) {
  await vi.advanceTimersByTimeAsync(300);
  return operation;
}

describe('lead services and demo reset', () => {
  beforeEach(() => {
    vi.useFakeTimers();
    localStorage.clear();
  });

  afterEach(() => {
    vi.useRealTimers();
    vi.resetModules();
  });

  it('records create and update events, then removes a deleted lead history', async () => {
    const { leadsService } = await import('./leadsService');
    const { storage } = await import('./storage');
    const seed = storage.leads()[20];
    const owner = { id: 'owner', role: 'owner' };
    const created: Lead = { ...seed, id: 'test-lead', status: 'New' };
    await runWithTimers(leadsService.create(created));
    expect(storage.events().at(-1)?.type).toBe('lead_created');

    await runWithTimers(leadsService.update('test-lead', { status: 'Meeting Booked' }, owner));
    expect(storage.events().at(-1)?.type).toBe('meeting_booked');

    await runWithTimers(leadsService.remove('test-lead', owner));
    expect(storage.leads().some((item) => item.id === 'test-lead')).toBe(false);
    expect(storage.events().some((event) => event.leadId === 'test-lead')).toBe(false);
  });

  it('resetDemoData clears saved changes and restores seed fallbacks', async () => {
    const { resetDemoData } = await import('./resetDemoData');
    const { storage } = await import('./storage');
    const { leads } = await import('../data/seed');
    storage.saveLeads([]);
    expect(storage.leads()).toHaveLength(0);
    resetDemoData();
    expect(storage.leads()).toHaveLength(leads.length);
  });

  it('persists notification read state through settingsService', async () => {
    const { settingsService } = await import('./settingsService');
    expect(settingsService.readNotificationIds()).toEqual([]);
    settingsService.markNotificationsRead(['event-1', 'event-2']);
    expect(settingsService.readNotificationIds()).toEqual(['event-1', 'event-2']);
  });

  it('migrates saved Contacted statuses and seeded sale values', async () => {
    const { storage } = await import('./storage');
    const { leads } = await import('../data/seed');
    const contacted = { ...leads[20], status: 'Contacted' };
    const oldSale = { ...leads[0], saleValue: 98_000_000 };
    localStorage.setItem('leadflow.leads', JSON.stringify([contacted, oldSale]));

    const migrated = storage.leads();
    expect(migrated[0].status).toBe('New');
    expect(migrated[1].saleValue).toBe(leads[0].saleValue);
    expect(JSON.parse(localStorage.getItem('leadflow.leads') ?? '[]')).toMatchObject([
      { status: 'New' },
      { saleValue: leads[0].saleValue },
    ]);
  });

  it('enforces report scopes for an agent in the service layer', async () => {
    const { reportsService } = await import('./reportsService');
    const agent = { id: 'amaka', role: 'agent' };
    const businessAttempt = await runWithTimers(reportsService.load(agent, { view: 'business' }));
    const ownReport = await runWithTimers(
      reportsService.load(agent, { view: 'individual', agentId: 'amaka' }),
    );
    const otherAgentAttempt = await runWithTimers(
      reportsService.load(agent, { view: 'individual', agentId: 'chidi' }),
    );

    expect(businessAttempt.allowed).toBe(false);
    expect(businessAttempt.leads.every((lead) => lead.agentId === agent.id)).toBe(true);
    expect(ownReport.allowed).toBe(true);
    expect(ownReport.leads.every((lead) => lead.agentId === agent.id)).toBe(true);
    expect(otherAgentAttempt.allowed).toBe(false);
    expect(otherAgentAttempt.leads.every((lead) => lead.agentId === agent.id)).toBe(true);
  });

  it.each([
    {
      outcome: 'reached',
      status: 'Interested',
      events: ['followup_outcome', 'contacted', 'interested', 'followup_scheduled'],
    },
    {
      outcome: 'no_answer',
      status: 'New',
      events: ['followup_outcome', 'followup_scheduled'],
    },
    {
      outcome: 'call_back_later',
      status: 'New',
      events: ['followup_outcome', 'contacted', 'followup_scheduled'],
    },
    {
      outcome: 'meeting_booked',
      status: 'Meeting Booked',
      events: ['followup_outcome', 'contacted', 'meeting_booked', 'followup_scheduled'],
    },
    {
      outcome: 'not_interested',
      status: 'Lost',
      events: ['followup_outcome', 'contacted', 'lost'],
    },
    { outcome: 'sale_made', status: 'Won', events: ['followup_outcome', 'contacted', 'won'] },
  ] as const)('logs $outcome outcomes with their status and events', async (scenario) => {
    const { leadsService } = await import('./leadsService');
    const { storage } = await import('./storage');
    const lead = storage.leads()[20];
    const mutation = await runWithTimers(
      leadsService.logFollowUpOutcome(
        lead.id,
        {
          outcome: scenario.outcome,
          nextFollowUpDate: new Date(2026, 9, 21, 12).toISOString(),
          saleValue: scenario.outcome === 'sale_made' ? 50_000_000 : undefined,
          closedAt: scenario.outcome === 'sale_made' ? '2026-10-20' : undefined,
          lostReason: scenario.outcome === 'not_interested' ? 'Budget mismatch' : undefined,
        },
        { id: 'owner', role: 'owner' },
      ),
    );
    expect(mutation?.lead.status).toBe(scenario.status);
    expect(mutation?.lead.saleValue).toBe(
      scenario.outcome === 'sale_made' ? 50_000_000 : undefined,
    );
    expect(mutation?.lead.nextFollowUpDate).toBe(
      scenario.outcome === 'not_interested' || scenario.outcome === 'sale_made'
        ? undefined
        : new Date(2026, 9, 21, 12).toISOString(),
    );
    expect(
      mutation?.createdEventIds.map(
        (id) => storage.events().find((event) => event.id === id)?.type,
      ),
    ).toEqual(scenario.events);
    const outcomeEvent = storage
      .events()
      .find(
        (event) =>
          mutation?.createdEventIds.includes(event.id) && event.type === 'followup_outcome',
      );
    expect(outcomeEvent?.meta?.scheduledFor).toBe(lead.nextFollowUpDate ?? '');
  });

  it('undoes a logged outcome by restoring the lead and removing its events', async () => {
    const { leadsService } = await import('./leadsService');
    const { storage } = await import('./storage');
    const previousLead = storage.leads()[20];
    const previousEventCount = storage.events().length;
    const mutation = await runWithTimers(
      leadsService.logFollowUpOutcome(
        previousLead.id,
        {
          outcome: 'reached',
          nextFollowUpDate: new Date(2026, 9, 21, 12).toISOString(),
        },
        { id: 'owner', role: 'owner' },
      ),
    );
    if (!mutation) throw new Error('Expected outcome mutation');
    const undone = await runWithTimers(
      leadsService.undoFollowUpOutcome(
        previousLead.id,
        mutation.previousLead,
        mutation.createdEventIds,
        { id: 'owner', role: 'owner' },
      ),
    );

    expect(undone).toBe(true);
    expect(storage.leads().find((lead) => lead.id === previousLead.id)).toEqual(previousLead);
    expect(storage.events()).toHaveLength(previousEventCount);
    expect(storage.events().some((event) => mutation.createdEventIds.includes(event.id))).toBe(
      false,
    );
  });

  it('completes and reschedules follow-ups with persisted event history', async () => {
    const { leadsService } = await import('./leadsService');
    const { storage } = await import('./storage');
    const lead = storage
      .leads()
      .find((item) => item.nextFollowUpDate && item.status !== 'Won' && item.status !== 'Lost');
    if (!lead) throw new Error('Expected a seeded active follow-up');
    const viewer = { id: lead.agentId, role: 'agent' };
    const tomorrow = new Date(2026, 9, 21, 12).toISOString();
    await runWithTimers(leadsService.rescheduleFollowUp(lead.id, tomorrow, viewer));
    expect(storage.leads().find((item) => item.id === lead.id)?.nextFollowUpDate).toBe(tomorrow);
    expect(storage.events().at(-1)).toMatchObject({ type: 'followup_scheduled', leadId: lead.id });
    await runWithTimers(leadsService.completeFollowUp(lead.id, viewer));
    expect(storage.leads().find((item) => item.id === lead.id)?.nextFollowUpDate).toBeUndefined();
    expect(storage.events().at(-1)).toMatchObject({ type: 'followup_completed', leadId: lead.id });
  });

  it('enforces agent scope for lists, details, and mutation assignment', async () => {
    const { leadsService } = await import('./leadsService');
    const { storage } = await import('./storage');
    const agent = { id: 'amaka', role: 'agent' };
    const owner = { id: 'owner', role: 'owner' };
    const visible = await runWithTimers(leadsService.list(agent));
    expect(visible.length).toBeGreaterThan(0);
    expect(visible.every((lead) => lead.agentId === 'amaka')).toBe(true);
    const anotherAgentLead = storage.leads().find((lead) => lead.agentId === 'chidi');
    expect(anotherAgentLead).toBeDefined();
    expect(await runWithTimers(leadsService.get(anotherAgentLead!.id, agent))).toBeUndefined();
    const clone: Lead = { ...storage.leads()[0], id: 'assigned-test' };
    const created = await runWithTimers(leadsService.create(clone, agent));
    expect(created.agentId).toBe('amaka');
    await runWithTimers(leadsService.update(created.id, { agentId: 'chidi' }, agent));
    expect(storage.leads().find((lead) => lead.id === created.id)?.agentId).toBe('amaka');
    await runWithTimers(leadsService.remove(created.id, owner));
  });

  it('defaults handler to the current user and records the current user as event actor', async () => {
    const { leadsService } = await import('./leadsService');
    const { storage } = await import('./storage');
    const owner = { id: 'owner', role: 'owner' };
    const agent = { id: 'amaka', role: 'agent' };
    const seed = storage.leads()[0];
    const ownerLead = await runWithTimers(
      leadsService.create({ ...seed, id: 'owner-direct', agentId: owner.id }, owner),
    );
    expect(ownerLead.agentId).toBe('owner');
    expect(storage.events().at(-1)?.agentId).toBe('owner');
    const agentLead = await runWithTimers(
      leadsService.create({ ...seed, id: 'agent-owned', agentId: 'owner' }, agent),
    );
    expect(agentLead.agentId).toBe('amaka');
    expect(storage.events().at(-1)?.agentId).toBe('amaka');
    await runWithTimers(leadsService.update(ownerLead.id, { agentId: 'chidi' }, owner));
    expect(storage.events().at(-1)).toMatchObject({ type: 'assigned', agentId: 'owner' });
    expect(
      (await runWithTimers(leadsService.list(agent))).some((lead) => lead.id === ownerLead.id),
    ).toBe(false);
    await runWithTimers(leadsService.remove(ownerLead.id, owner));
    await runWithTimers(leadsService.remove(agentLead.id, owner));
  });
});
