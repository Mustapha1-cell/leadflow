import type { Lead, LeadEvent } from '../types';
import { visibleLeads } from '../lib/selectors';
import { storage } from './storage';

type Viewer = { id: string; role: string };
export type FollowUpOutcome =
  'reached' | 'no_answer' | 'call_back_later' | 'meeting_booked' | 'not_interested' | 'sale_made';
export type FollowUpOutcomeInput = {
  outcome: FollowUpOutcome;
  note?: string;
  nextFollowUpDate?: string;
  saleValue?: number;
  closedAt?: string;
  lostReason?: string;
};
export type FollowUpOutcomeMutation = {
  previousLead: Lead;
  lead: Lead;
  createdEventIds: string[];
};
const delay = () => new Promise<void>((resolve) => setTimeout(resolve, 300));
const createId = () => globalThis.crypto?.randomUUID?.() ?? `${Date.now()}-${Math.random()}`;
const announceChange = () => window.dispatchEvent(new Event('leadflow:changed'));

function createEvent(
  lead: Lead,
  type: LeadEvent['type'],
  actorId = lead.agentId,
  meta?: LeadEvent['meta'],
  at = new Date().toISOString(),
): LeadEvent {
  return {
    id: createId(),
    leadId: lead.id,
    type,
    at,
    agentId: actorId,
    meta,
  };
}

function eventTypeForUpdate(previous: Lead, next: Lead): LeadEvent['type'] {
  if (previous.agentId !== next.agentId) return 'assigned';
  if (previous.nextFollowUpDate !== next.nextFollowUpDate && next.nextFollowUpDate)
    return 'followup_scheduled';
  if (previous.status !== next.status) {
    const statusEvents: Partial<Record<Lead['status'], LeadEvent['type']>> = {
      Interested: 'interested',
      'Meeting Booked': 'meeting_booked',
      Won: 'won',
      Lost: 'lost',
    };
    return statusEvents[next.status] ?? 'lead_updated';
  }
  if (previous.lastContactDate !== next.lastContactDate) return 'contacted';
  return 'lead_updated';
}

export const leadsService = {
  async list(viewer?: Viewer) {
    await delay();
    return visibleLeads(storage.leads(), viewer?.id, viewer?.role === 'owner');
  },
  async get(id: string, viewer?: Viewer) {
    await delay();
    return visibleLeads(storage.leads(), viewer?.id, viewer?.role === 'owner').find(
      (lead) => lead.id === id,
    );
  },
  async create(input: Lead, viewer?: Viewer) {
    await delay();
    const lead = {
      ...input,
      agentId: viewer?.role === 'agent' ? viewer.id : input.agentId,
      id: input.id || createId(),
    };
    storage.saveLeads([...storage.leads(), lead]);
    storage.saveEvents([...storage.events(), createEvent(lead, 'lead_created', viewer?.id)]);
    announceChange();
    return lead;
  },
  async update(id: string, patch: Partial<Lead>, viewer?: Viewer) {
    await delay();
    const leads = storage.leads();
    const previous = visibleLeads(leads, viewer?.id, viewer?.role === 'owner').find(
      (lead) => lead.id === id,
    );
    if (!previous) return undefined;
    const safePatch = viewer?.role === 'agent' ? { ...patch, agentId: viewer.id } : patch;
    const updated = { ...previous, ...safePatch };
    storage.saveLeads(leads.map((lead) => (lead.id === id ? updated : lead)));
    const changedEvents: LeadEvent[] = [];
    if (previous.agentId !== updated.agentId)
      changedEvents.push(createEvent(updated, 'assigned', viewer?.id));
    if (previous.status !== updated.status)
      changedEvents.push(createEvent(updated, eventTypeForUpdate(previous, updated), viewer?.id));
    if (previous.nextFollowUpDate !== updated.nextFollowUpDate && updated.nextFollowUpDate)
      changedEvents.push(
        createEvent(updated, 'followup_scheduled', viewer?.id, {
          scheduledFor: updated.nextFollowUpDate,
        }),
      );
    if (!changedEvents.length) {
      changedEvents.push(
        createEvent(
          updated,
          'lead_updated',
          viewer?.id,
          previous.notes !== updated.notes ? { note: patch.notes ?? '' } : undefined,
        ),
      );
    }
    storage.saveEvents([...storage.events(), ...changedEvents]);
    announceChange();
    return updated;
  },
  async remove(id: string, viewer?: Viewer) {
    await delay();
    const leads = storage.leads();
    const lead = visibleLeads(leads, viewer?.id, viewer?.role === 'owner').find(
      (item) => item.id === id,
    );
    if (!lead) return;
    storage.saveLeads(leads.filter((item) => item.id !== id));
    storage.saveEvents(storage.events().filter((event) => event.leadId !== id));
    announceChange();
  },
  async completeFollowUp(id: string, viewer?: Viewer) {
    await delay();
    const leads = storage.leads();
    const lead = visibleLeads(leads, viewer?.id, viewer?.role === 'owner').find(
      (item) => item.id === id,
    );
    if (!lead || lead.status === 'Won' || lead.status === 'Lost') return undefined;
    const completedAt = new Date().toISOString();
    const updated = { ...lead, nextFollowUpDate: undefined, lastContactDate: completedAt };
    storage.saveLeads(leads.map((item) => (item.id === id ? updated : item)));
    storage.saveEvents([
      ...storage.events(),
      createEvent(updated, 'followup_completed', viewer?.id, {
        scheduledFor: lead.nextFollowUpDate ?? '',
        completedAt,
      }),
    ]);
    announceChange();
    return updated;
  },
  async rescheduleFollowUp(id: string, nextFollowUpDate: string, viewer?: Viewer) {
    await delay();
    const leads = storage.leads();
    const lead = visibleLeads(leads, viewer?.id, viewer?.role === 'owner').find(
      (item) => item.id === id,
    );
    if (!lead || lead.status === 'Won' || lead.status === 'Lost') return undefined;
    const updated = { ...lead, nextFollowUpDate };
    storage.saveLeads(leads.map((item) => (item.id === id ? updated : item)));
    storage.saveEvents([
      ...storage.events(),
      createEvent(updated, 'followup_scheduled', viewer?.id, {
        scheduledFor: nextFollowUpDate,
        ...(lead.nextFollowUpDate ? { replacesScheduledFor: lead.nextFollowUpDate } : {}),
      }),
    ]);
    announceChange();
    return updated;
  },
  async logFollowUpOutcome(
    id: string,
    input: FollowUpOutcomeInput,
    viewer?: Viewer,
  ): Promise<FollowUpOutcomeMutation | undefined> {
    await delay();
    const leads = storage.leads();
    const previousLead = visibleLeads(leads, viewer?.id, viewer?.role === 'owner').find(
      (lead) => lead.id === id,
    );
    if (!previousLead || previousLead.status === 'Won' || previousLead.status === 'Lost')
      return undefined;

    const closesLead = input.outcome === 'not_interested' || input.outcome === 'sale_made';
    if (
      !closesLead &&
      (!input.nextFollowUpDate || !Number.isFinite(Date.parse(input.nextFollowUpDate)))
    )
      return undefined;
    if (
      input.outcome === 'sale_made' &&
      (!input.saleValue ||
        !Number.isFinite(input.saleValue) ||
        input.saleValue <= 0 ||
        !input.closedAt)
    )
      return undefined;
    if (input.outcome === 'sale_made' && !Number.isFinite(Date.parse(input.closedAt ?? '')))
      return undefined;
    if (input.outcome === 'not_interested' && !input.lostReason) return undefined;

    const at = new Date().toISOString();
    const note = input.note?.trim();
    const status: Lead['status'] =
      input.outcome === 'reached'
        ? 'Interested'
        : input.outcome === 'meeting_booked'
          ? 'Meeting Booked'
          : input.outcome === 'not_interested'
            ? 'Lost'
            : input.outcome === 'sale_made'
              ? 'Won'
              : previousLead.status;
    const closingDate =
      input.outcome === 'sale_made' && input.closedAt
        ? input.closedAt.length === 10
          ? new Date(`${input.closedAt}T12:00:00`).toISOString()
          : new Date(input.closedAt).toISOString()
        : input.outcome === 'not_interested'
          ? at
          : undefined;
    const updated: Lead = {
      ...previousLead,
      status,
      lastContactDate: at,
      nextFollowUpDate: closesLead ? undefined : input.nextFollowUpDate,
      saleValue: input.outcome === 'sale_made' ? input.saleValue : undefined,
      lostReason:
        input.outcome === 'not_interested'
          ? `${input.lostReason}${note ? `: ${note}` : ''}`
          : undefined,
      closedAt: closingDate,
      notes: note
        ? `${previousLead.notes ? `${previousLead.notes}\n` : ''}${at.slice(0, 10)}: ${note}`
        : previousLead.notes,
    };
    const meta = {
      outcome: input.outcome.replaceAll('_', ' '),
      scheduledFor: previousLead.nextFollowUpDate ?? '',
      ...(note ? { note } : {}),
    };
    const eventTypes: LeadEvent['type'][] = ['followup_outcome'];
    if (input.outcome !== 'no_answer') eventTypes.push('contacted');
    if (input.outcome === 'reached') eventTypes.push('interested');
    if (input.outcome === 'meeting_booked') eventTypes.push('meeting_booked');
    if (input.outcome === 'not_interested') eventTypes.push('lost');
    if (input.outcome === 'sale_made') eventTypes.push('won');
    if (!closesLead) eventTypes.push('followup_scheduled');
    const createdEvents = eventTypes.map((type) =>
      createEvent(
        updated,
        type,
        viewer?.id ?? updated.agentId,
        type === 'followup_scheduled'
          ? { ...meta, scheduledFor: input.nextFollowUpDate ?? '' }
          : meta,
        at,
      ),
    );

    storage.saveLeads(leads.map((lead) => (lead.id === id ? updated : lead)));
    storage.saveEvents([...storage.events(), ...createdEvents]);
    announceChange();
    return { previousLead, lead: updated, createdEventIds: createdEvents.map((event) => event.id) };
  },
  async undoFollowUpOutcome(
    id: string,
    previousLead: Lead,
    createdEventIds: string[],
    viewer?: Viewer,
  ) {
    await delay();
    const leads = storage.leads();
    const visible = visibleLeads(leads, viewer?.id, viewer?.role === 'owner').some(
      (lead) => lead.id === id,
    );
    if (!visible) return false;
    const eventIds = new Set(createdEventIds);
    storage.saveLeads(leads.map((lead) => (lead.id === id ? previousLead : lead)));
    storage.saveEvents(storage.events().filter((event) => !eventIds.has(event.id)));
    announceChange();
    return true;
  },
};
