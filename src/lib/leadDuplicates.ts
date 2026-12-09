import type { Lead } from '../types';
import { normalizeNigerianPhone } from './phones';

export type DuplicateMatch = {
  lead: Lead;
  reason: 'phone' | 'name';
};

function normalizedName(value: string) {
  return value
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLocaleLowerCase()
    .replace(/[\p{P}\p{S}]/gu, ' ')
    .trim()
    .split(/\s+/)
    .filter(Boolean)
    .sort()
    .join(' ');
}

export function findLeadDuplicates(
  leads: Lead[],
  name: string,
  phone: string,
  excludeId?: string,
): DuplicateMatch[] {
  const candidates = leads.filter((lead) => lead.id !== excludeId);
  const normalizedPhone = normalizeNigerianPhone(phone);
  const phoneMatches = normalizedPhone
    ? candidates.filter((lead) => normalizeNigerianPhone(lead.phone) === normalizedPhone)
    : [];

  if (phoneMatches.length) return phoneMatches.map((lead) => ({ lead, reason: 'phone' }));

  const nameKey = normalizedName(name);
  if (!nameKey) return [];
  return candidates
    .filter((lead) => normalizedName(lead.name) === nameKey)
    .map((lead) => ({ lead, reason: 'name' }));
}
