// @vitest-environment jsdom
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { isRateCacheFresh, ratesService, type RateSnapshot } from './ratesService';
import { storage } from './storage';

const now = Date.parse('2026-10-20T12:00:00.000Z');
const cached: RateSnapshot = {
  base: 'USD',
  rates: { NGN: 1333.33, USD: 1, EUR: 0.92, GBP: 0.79 },
  updatedAt: new Date(now - 13 * 60 * 60 * 1000).toISOString(),
  source: 'open.er-api.com',
};
beforeEach(() => localStorage.clear());

describe('rate service', () => {
  it('checks the twelve hour freshness boundary', () => {
    expect(
      isRateCacheFresh(
        { ...cached, updatedAt: new Date(now - 11 * 60 * 60 * 1000).toISOString() },
        now,
      ),
    ).toBe(true);
    expect(isRateCacheFresh(cached, now)).toBe(false);
  });
  it('uses a cached snapshot when fetching fails', async () => {
    storage.saveRateCache(cached);
    const result = await ratesService.load(async () => {
      throw new Error('offline');
    }, now);
    expect(result.snapshot).toEqual(cached);
    expect(result.error).toBe('offline');
  });
  it('returns no non-NGN rates when fetch fails without cache', async () => {
    const result = await ratesService.load(async () => {
      throw new Error('offline');
    }, now);
    expect(result.snapshot).toBeUndefined();
    expect(result.error).toBe('offline');
  });
  it('fetches and caches validated USD-based rates', async () => {
    const fetcher = vi.fn(
      async () =>
        new Response(
          JSON.stringify({
            result: 'success',
            base_code: 'USD',
            rates: { NGN: 1333.33, EUR: 0.92, GBP: 0.79 },
            time_last_update_utc: 'Mon, 19 Oct 2026 00:00:01 +0000',
          }),
          { status: 200 },
        ),
    );
    const result = await ratesService.load(fetcher, now);
    expect(fetcher).toHaveBeenCalledOnce();
    expect(result.snapshot?.rates.NGN).toBe(1333.33);
    expect(result.snapshot?.rates.USD).toBe(1);
    expect(storage.rateCache<RateSnapshot>()).toEqual(result.snapshot);
  });
});
