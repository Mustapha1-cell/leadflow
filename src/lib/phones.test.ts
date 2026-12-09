import { describe, expect, it } from 'vitest';
import { formatNigerianPhone, normalizeNigerianPhone } from './phones';

describe('normalizeNigerianPhone', () => {
  it.each([
    '+234 803 100 0000',
    '234-803-100-0000',
    '0803 100 0000',
    '0812-100-0000',
    '0703 100 0000',
    '0906 100 0000',
  ])('normalizes %s', (phone) => {
    expect(normalizeNigerianPhone(phone)).toMatch(/^\+234(80|81|70|90)\d{8}$/);
  });

  it('returns null for invalid numbers', () => {
    expect(normalizeNigerianPhone('12345')).toBeNull();
  });

  it('formats supported numbers with readable groups', () => {
    expect(formatNigerianPhone('08138763643')).toBe('+234 813 876 3643');
  });
});
