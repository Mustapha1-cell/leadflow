// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from 'vitest';
import { followUpState } from '../lib/selectors';

describe('demo seed guarantees', () => {
  afterEach(() => {
    vi.useRealTimers();
    vi.resetModules();
  });

  it('provides the required role, follow-up, and outcome mix relative to the mocked date', async () => {
    const now = new Date(2026, 9, 20, 12);
    vi.useFakeTimers();
    vi.setSystemTime(now);
    vi.resetModules();
    const { agents, leads, events } = await import('./seed');
    const counts = leads.reduce<Record<string, number>>((result, item) => {
      const state = followUpState(item, now);
      result[state] = (result[state] ?? 0) + 1;
      return result;
    }, {});

    expect(agents.filter((agent) => agent.role === 'agent')).toHaveLength(4);
    expect(agents.filter((agent) => agent.role === 'owner')).toHaveLength(1);
    expect(leads).toHaveLength(60);
    expect(
      events.every(
        (event) => event.agentId === leads.find((lead) => lead.id === event.leadId)?.agentId,
      ),
    ).toBe(true);
    expect(new Set(events.map((event) => event.at.slice(0, 10))).size).toBeGreaterThanOrEqual(8);
    expect(new Set(events.map((event) => event.agentId)).size).toBeGreaterThanOrEqual(3);
    expect(events[0].at >= events[events.length - 1].at).toBe(true);
    expect(counts['due-today']).toBeGreaterThanOrEqual(6);
    expect(counts.overdue).toBeGreaterThanOrEqual(8);
    expect(counts.upcoming).toBeGreaterThanOrEqual(12);
    expect(counts.unscheduled).toBeGreaterThanOrEqual(6);
    expect(leads.filter((item) => item.status === 'Won' && item.saleValue).length).toBe(10);
    expect(leads.filter((item) => item.status === 'Lost' && item.lostReason).length).toBe(8);
    const previousReportingMonth = new Date(now.getFullYear(), now.getMonth() - 1, 15);
    const reportingMonthKey = `${previousReportingMonth.getFullYear()}-${String(
      previousReportingMonth.getMonth() + 1,
    ).padStart(2, '0')}`;
    const dueInPreviousMonth = events.filter(
      (event) =>
        event.type === 'followup_scheduled' &&
        String(event.meta?.scheduledFor ?? '').slice(0, 7) === reportingMonthKey,
    );
    expect(new Set(dueInPreviousMonth.map((event) => event.leadId)).size).toBeGreaterThanOrEqual(5);
    expect(
      new Set(
        dueInPreviousMonth
          .filter((event) => event.agentId === 'amaka')
          .map((event) => event.leadId),
      ).size,
    ).toBeGreaterThanOrEqual(5);
    expect(
      leads.every(
        (item) => (now.getTime() - new Date(item.dateReceived).getTime()) / 86_400_000 <= 90,
      ),
    ).toBe(true);
    const sourceCounts = leads.reduce<Record<string, number>>((result, item) => {
      result[item.source] = (result[item.source] ?? 0) + 1;
      return result;
    }, {});
    expect(sourceCounts.WhatsApp).toBeGreaterThan(sourceCounts.Instagram);
    expect(sourceCounts.WhatsApp).toBeGreaterThan(sourceCounts.Referral);
    expect(leads.some((item) => item.property?.includes('Maitama'))).toBe(true);
    expect(leads.some((item) => item.property?.includes('Gwarinpa'))).toBe(true);
    expect(leads.some((item) => item.property?.includes('Lekki'))).toBe(true);
    for (const lead of leads) {
      const property = lead.property?.toLowerCase() ?? '';
      if (property.includes('duplex') || property.includes('terrace')) {
        expect(lead.budget).toBeGreaterThanOrEqual(90_000_000);
        expect(lead.budget).toBeLessThanOrEqual(450_000_000);
      }
      if (property.includes('flat') || property.includes('apartment')) {
        expect(lead.budget).toBeGreaterThanOrEqual(35_000_000);
        expect(lead.budget).toBeLessThanOrEqual(120_000_000);
      }
      if (/\bland\b/.test(property)) {
        expect(lead.budget).toBeGreaterThanOrEqual(15_000_000);
        expect(lead.budget).toBeLessThanOrEqual(200_000_000);
      }
      if (property.includes('office') || property.includes('self-contain')) {
        expect(lead.budget).toBeGreaterThanOrEqual(1_500_000);
        expect(lead.budget).toBeLessThanOrEqual(12_000_000);
      }
    }
    expect(
      leads.every((item) => item.phone.startsWith('+234') || /^0[789][01]/.test(item.phone)),
    ).toBe(true);
    const monthCounts = leads.reduce<Record<string, number>>((result, item) => {
      const month = new Date(item.dateReceived).toISOString().slice(0, 7);
      result[month] = (result[month] ?? 0) + 1;
      return result;
    }, {});
    const currentMonth = now.toISOString().slice(0, 7);
    const previousMonthDate = new Date(now.getFullYear(), now.getMonth() - 1, 1);
    const previousMonth = previousMonthDate.toISOString().slice(0, 7);
    expect(monthCounts[currentMonth]).not.toBe(monthCounts[previousMonth]);
  });
});
