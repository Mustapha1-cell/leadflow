export function dayStart(value: Date | string) {
  const d = new Date(value);
  d.setHours(0, 0, 0, 0);
  return d;
}
export function dateOffset(days: number, from = new Date()) {
  const d = new Date(from);
  d.setDate(d.getDate() + days);
  return d.toISOString();
}
export function isSameDay(a: Date | string, b: Date | string) {
  return dayStart(a).getTime() === dayStart(b).getTime();
}

export function formatDate(value: Date | string) {
  return new Intl.DateTimeFormat('en-NG', {
    day: 'numeric',
    month: 'short',
  }).format(new Date(value));
}
