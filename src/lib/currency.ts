import type { DisplayCurrency } from '../types';

export const CURRENCY = '₦';
export type ExchangeRates = Record<DisplayCurrency, number>;

function convert(amountNgn: number, currency: DisplayCurrency, rates: ExchangeRates) {
  if (currency === 'NGN') return amountNgn;
  const ngnPerUsd = rates.NGN;
  const usdPerNgn = ngnPerUsd > 0 ? 1 / ngnPerUsd : 0;
  return usdPerNgn > 0 ? amountNgn * usdPerNgn * rates[currency] : 0;
}

export function formatMoney(
  amountNgn: number,
  currency: DisplayCurrency = 'NGN',
  rates: ExchangeRates = { NGN: 1, USD: 0, EUR: 0, GBP: 0 },
) {
  return new Intl.NumberFormat(currency === 'NGN' ? 'en-NG' : 'en-US', {
    style: 'currency',
    currency,
    maximumFractionDigits: currency === 'NGN' ? 0 : 2,
  }).format(convert(amountNgn, currency, rates));
}

export function formatCompactMoney(
  amountNgn: number,
  currency: DisplayCurrency = 'NGN',
  rates: ExchangeRates = { NGN: 1, USD: 0, EUR: 0, GBP: 0 },
) {
  const amount = convert(amountNgn, currency, rates);
  const symbol = new Intl.NumberFormat(currency === 'NGN' ? 'en-NG' : 'en-US', {
    style: 'currency',
    currency,
    maximumFractionDigits: 0,
  })
    .format(0)
    .replace(/[\d,\s.]/g, '');
  const abs = Math.abs(amount);
  if (abs >= 1e9)
    return `${symbol}${(amount / 1e9).toFixed(abs >= 1e10 ? 0 : 1).replace(/\.0$/, '')}B`;
  if (abs >= 1e6)
    return `${symbol}${(amount / 1e6).toFixed(abs >= 1e8 ? 0 : 1).replace(/\.0$/, '')}M`;
  if (abs >= 1e3) return `${symbol}${(amount / 1e3).toFixed(0)}K`;
  return formatMoney(amountNgn, currency, rates);
}

export const formatCurrency = (value: number) => formatMoney(value);
export const formatCompactCurrency = (value: number) => formatCompactMoney(value);
