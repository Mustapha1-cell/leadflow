import type { DisplayCurrency } from '../types';
import { storage } from './storage';

export type RateSnapshot = {
  base: 'USD';
  rates: Record<DisplayCurrency, number>;
  updatedAt: string;
  source: string;
};
export type RateResult = { snapshot?: RateSnapshot; cached: boolean; error?: string };
const CACHE_MAX_AGE = 12 * 60 * 60 * 1000;
const ENDPOINT = 'https://open.er-api.com/v6/latest/USD';

export function isRateCacheFresh(snapshot: RateSnapshot, now = Date.now()) {
  const age = now - new Date(snapshot.updatedAt).getTime();
  return Number.isFinite(age) && age >= 0 && age < CACHE_MAX_AGE;
}

function toSnapshot(data: unknown): RateSnapshot {
  const body = data as {
    result?: string;
    base_code?: string;
    rates?: Record<string, number>;
    time_last_update_utc?: string;
  };
  const rates = body.rates;
  if (
    body.result !== 'success' ||
    !rates ||
    body.base_code !== 'USD' ||
    !['NGN', 'EUR', 'GBP'].every((key) => Number(rates[key]) > 0)
  ) {
    throw new Error('Exchange rate response was incomplete.');
  }
  return {
    base: 'USD',
    rates: { NGN: Number(rates.NGN), USD: 1, EUR: Number(rates.EUR), GBP: Number(rates.GBP) },
    updatedAt: body.time_last_update_utc
      ? new Date(body.time_last_update_utc).toISOString()
      : new Date().toISOString(),
    source: 'open.er-api.com',
  };
}

export const ratesService = {
  async load(fetcher: typeof fetch = fetch, now = Date.now()): Promise<RateResult> {
    const cached = storage.rateCache<RateSnapshot>();
    if (cached && isRateCacheFresh(cached, now)) return { snapshot: cached, cached: true };
    try {
      const response = await fetcher(ENDPOINT);
      if (!response.ok) throw new Error(`Exchange rate request failed (${response.status}).`);
      const snapshot = toSnapshot(await response.json());
      storage.saveRateCache(snapshot);
      return { snapshot, cached: false };
    } catch (error) {
      return {
        snapshot: cached,
        cached: true,
        error: error instanceof Error ? error.message : 'Rates unavailable.',
      };
    }
  },
};
