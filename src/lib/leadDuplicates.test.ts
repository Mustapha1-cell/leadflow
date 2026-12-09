import { describe, expect, it } from 'vitest';
import { findLeadDuplicates } from './leadDuplicates';
import type { Lead } from '../types';

const lead = (id: string, name: string, phone: string): Lead => ({
  id,
  name,
  phone,
  source: 'WhatsApp',
  status: 'New',
  dateReceived: '2026-10-20T00:00:00.000Z',
  agentId: 'agent-1',
});

describe('findLeadDuplicates', () => {
  const existing = lead('lead-1', 'Shitta Mustapha', '+234 813 876 3643');

  it.each(['+234 813 876 3643', '08138763643', '2348138763643', '0813-876-3643'])(
    'matches equivalent phone format %s',
    (phone) => {
      expect(findLeadDuplicates([existing], 'Different Prospect', phone)).toEqual([
        { lead: existing, reason: 'phone' },
      ]);
    },
  );

  it('matches a similar name without regard to case or word order', () => {
    expect(findLeadDuplicates([existing], 'mustapha shitta', '08031234567')).toEqual([
      { lead: existing, reason: 'name' },
    ]);
  });

  it('excludes the current record while editing', () => {
    expect(findLeadDuplicates([existing], existing.name, existing.phone, existing.id)).toEqual([]);
  });

  it('does not match different phone numbers and names', () => {
    expect(findLeadDuplicates([existing], 'Another Person', '08031234567')).toEqual([]);
  });

  it('ignores an empty phone and an empty name', () => {
    expect(findLeadDuplicates([existing], '', '')).toEqual([]);
    expect(findLeadDuplicates([existing], '  ', '   ')).toEqual([]);
  });

  it('normalizes spaces and dashes consistently', () => {
    const spaced = lead('lead-2', 'Other Name', '234-813-876-3643');
    expect(findLeadDuplicates([spaced], 'New Name', ' 0813 876 3643 ')).toEqual([
      { lead: spaced, reason: 'phone' },
    ]);
  });
});
