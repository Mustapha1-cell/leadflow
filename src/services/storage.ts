import { agents, events, leads } from '../data/seed';
import type { Agent, Lead, LeadEvent } from '../types';

const keys = {
  agents: 'leadflow.agents',
  leads: 'leadflow.leads',
  events: 'leadflow.events',
  user: 'leadflow.currentUser',
  displayCurrency: 'leadflow.displayCurrency',
  rateCache: 'leadflow.rateCache',
  readNotifications: 'leadflow.readNotifications',
};

const seedLeadsById = new Map(leads.map((lead) => [lead.id, lead]));
const seedEventsById = new Map(events.map((event) => [event.id, event]));
const legacySeedAgentIdsByLeadId = new Map(
  leads.map((lead, index) => [lead.id, agents[1 + (index % 4)].id]),
);
const legacySeedSaleValuesById = new Map(
  leads.map((lead, index) => [
    lead.id,
    [98_000_000, 125_000_000, 420_000_000, 61_000_000][index % 4],
  ]),
);

function read<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback;
  }
}

function readLeads() {
  const savedLeads = read<Lead[]>(keys.leads, leads);
  let changed = false;
  const migrated = savedLeads.map((lead) => {
    const seedLead = seedLeadsById.get(lead.id);
    const status = (lead.status as string) === 'Contacted' ? 'New' : lead.status;
    const legacySaleValue = legacySeedSaleValuesById.get(lead.id);
    const isLegacySeedSale =
      lead.status === 'Won' && seedLead?.status === 'Won' && lead.saleValue === legacySaleValue;
    const saleValue = isLegacySeedSale ? seedLead.saleValue : lead.saleValue;
    const legacyAgentId = legacySeedAgentIdsByLeadId.get(lead.id);
    const agentId = seedLead && lead.agentId === legacyAgentId ? seedLead.agentId : lead.agentId;
    if (status === lead.status && saleValue === lead.saleValue && agentId === lead.agentId)
      return lead;
    changed = true;
    return { ...lead, status, saleValue, agentId };
  });
  if (changed) localStorage.setItem(keys.leads, JSON.stringify(migrated));
  return migrated;
}

function readEvents() {
  const savedEvents = read<LeadEvent[]>(keys.events, events);
  const currentLeadById = new Map(readLeads().map((lead) => [lead.id, lead]));
  let changed = false;
  const migrated = savedEvents.map((event) => {
    const seedEvent = seedEventsById.get(event.id);
    const legacyAgentId = legacySeedAgentIdsByLeadId.get(event.leadId);
    const currentLead = currentLeadById.get(event.leadId);
    if (
      !seedEvent ||
      !legacyAgentId ||
      currentLead?.agentId !== seedEvent.agentId ||
      event.agentId !== legacyAgentId ||
      seedEvent.agentId === legacyAgentId
    ) {
      return event;
    }
    changed = true;
    return { ...event, agentId: seedEvent.agentId };
  });
  if (changed) localStorage.setItem(keys.events, JSON.stringify(migrated));
  return migrated;
}

export const storage = {
  agents: () => read<Agent[]>(keys.agents, agents),
  leads: readLeads,
  events: readEvents,
  user: () => read<string>(keys.user, 'owner'),
  displayCurrency: () => read<'NGN' | 'USD' | 'EUR' | 'GBP'>(keys.displayCurrency, 'NGN'),
  rateCache: <T>() => read<T | undefined>(keys.rateCache, undefined),
  readNotifications: () => read<string[]>(keys.readNotifications, []),
  saveAgents: (value: Agent[]) => localStorage.setItem(keys.agents, JSON.stringify(value)),
  saveLeads: (value: Lead[]) => localStorage.setItem(keys.leads, JSON.stringify(value)),
  saveEvents: (value: LeadEvent[]) => localStorage.setItem(keys.events, JSON.stringify(value)),
  saveUser: (id: string) => localStorage.setItem(keys.user, JSON.stringify(id)),
  saveDisplayCurrency: (currency: 'NGN' | 'USD' | 'EUR' | 'GBP') =>
    localStorage.setItem(keys.displayCurrency, JSON.stringify(currency)),
  saveRateCache: <T>(value: T) => localStorage.setItem(keys.rateCache, JSON.stringify(value)),
  saveReadNotifications: (value: string[]) =>
    localStorage.setItem(keys.readNotifications, JSON.stringify(value)),
  reset: () =>
    Object.values(keys)
      .filter((key) => key !== keys.user)
      .forEach((key) => localStorage.removeItem(key)),
};
