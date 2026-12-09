import { visibleLeads } from '../lib/selectors';
import type { Agent, Lead, LeadEvent } from '../types';
import { storage } from './storage';

type Viewer = { id: string; role: string };
export type ReportScope = { view: 'business' | 'individual'; agentId?: string };
export type ReportDataset = {
  allowed: boolean;
  view: 'business' | 'individual';
  agentId?: string;
  leads: Lead[];
  events: LeadEvent[];
  agents: Agent[];
};

const delay = () => new Promise<void>((resolve) => setTimeout(resolve, 300));

export const reportsService = {
  async load(viewer: Viewer, requested: ReportScope): Promise<ReportDataset> {
    await delay();
    const isOwner = viewer.role === 'owner';
    const view = isOwner ? requested.view : 'individual';
    const agentId = isOwner
      ? view === 'individual'
        ? (requested.agentId ?? viewer.id)
        : undefined
      : viewer.id;
    const allowed =
      isOwner ||
      (requested.view === 'individual' &&
        (requested.agentId === undefined || requested.agentId === viewer.id));
    const allAgents = storage.agents();
    const allLeads = visibleLeads(storage.leads(), viewer.id, isOwner);
    const scopedLeads =
      view === 'business' ? allLeads : allLeads.filter((lead) => lead.agentId === agentId);
    const leadIds = new Set(scopedLeads.map((lead) => lead.id));
    const scopedEvents = storage.events().filter((event) => leadIds.has(event.leadId));
    return {
      allowed,
      view,
      agentId,
      leads: scopedLeads,
      events: scopedEvents,
      agents: isOwner ? allAgents : allAgents.filter((agent) => agent.id === viewer.id),
    };
  },
};
