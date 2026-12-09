import { describe, expect, it } from 'vitest';
import { formatCompactCurrency, formatCurrency, formatCompactMoney, formatMoney } from './currency';
import type { ExchangeRates } from './currency';
describe('currency formatters', () => {
  it('formats Naira with separators and no decimals', () =>
    expect(formatCurrency(1250000)).toBe('₦1,250,000'));
  it('formats chart and KPI values compactly', () => {
    expect(formatCompactCurrency(45000000)).toBe('₦45M');
    expect(formatCompactCurrency(1200000000)).toBe('₦1.2B');
  });
  it('converts from NGN and formats all supported currencies', () => {
    const rates: ExchangeRates = { NGN: 1333.33, USD: 1, EUR: 0.92, GBP: 0.79 };
    expect(formatMoney(1_000_000, 'USD', rates)).toContain('750');
    expect(formatMoney(1_000_000, 'EUR', rates)).toContain('690');
    expect(formatMoney(1_000_000, 'GBP', rates)).toContain('592');
    expect(formatMoney(1_000_000, 'NGN', rates)).toBe('₦1,000,000');
    expect(formatCompactMoney(1_000_000_000, 'USD', rates)).toContain('750K');
  });
});
