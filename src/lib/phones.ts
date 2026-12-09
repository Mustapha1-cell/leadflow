/** Return a Nigerian phone number in the canonical +234 format, or null when invalid. */
export function normalizeNigerianPhone(value: string): string | null {
  const digits = value.replace(/\D/g, '');
  let national = digits;
  if (digits.startsWith('234')) national = digits.slice(3);
  else if (digits.startsWith('0')) national = digits.slice(1);
  if (!/^(80|81|70|90)\d{8}$/.test(national)) return null;
  return `+234${national}`;
}

export function formatNigerianPhone(value: string): string {
  const normalized = normalizeNigerianPhone(value);
  return normalized
    ? `+234 ${normalized.slice(4, 7)} ${normalized.slice(7, 10)} ${normalized.slice(10)}`
    : value;
}
