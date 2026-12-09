import type { ReactNode } from 'react';
import type { LeadStatus } from '../../types';

const leadStatuses: Record<LeadStatus, string> = {
  New: 'blue',
  Interested: 'lime-outline',
  'Meeting Booked': 'amber',
  Won: 'green',
  Lost: 'red',
};

export function Badge({
  children,
  variant,
  className = '',
}: {
  children: ReactNode;
  variant?: string;
  className?: string;
}) {
  const key = typeof children === 'string' ? (children as LeadStatus) : undefined;
  const badgeVariant = variant ?? (key ? leadStatuses[key] : 'neutral');
  return (
    <span className={`badge ${badgeVariant} ${className}`}>
      <i aria-hidden="true" />
      {children}
    </span>
  );
}
