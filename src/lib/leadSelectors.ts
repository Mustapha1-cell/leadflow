import type { Lead, LeadSource, LeadStatus } from '../types';
import { followUpState, type FollowUpState } from './selectors';

export type LeadFilters = {
  query: string;
  status?: LeadStatus;
  source?: LeadSource;
  agentId?: string;
  followUp?: FollowUpState;
  sort: 'newest' | 'next-follow-up' | 'name';
};

export function selectLeads(leads: Lead[], filters: LeadFilters, now = new Date()) {
  const query = filters.query.trim().toLocaleLowerCase();
  return leads
    .filter((lead) => {
      const haystack = [lead.name, lead.phone, lead.property ?? ''].join(' ').toLocaleLowerCase();
      return (
        (!query || haystack.includes(query)) &&
        (!filters.status || lead.status === filters.status) &&
        (!filters.source || lead.source === filters.source) &&
        (!filters.agentId || lead.agentId === filters.agentId) &&
        (!filters.followUp || followUpState(lead, now) === filters.followUp)
      );
    })
    .sort((a, b) => {
      if (filters.sort === 'name') return a.name.localeCompare(b.name);
      if (filters.sort === 'next-follow-up') {
        return (a.nextFollowUpDate ?? '9999').localeCompare(b.nextFollowUpDate ?? '9999');
      }
      return b.dateReceived.localeCompare(a.dateReceived);
    });
}
