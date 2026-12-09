import type { ReactNode } from 'react';

type EmptyStateProps = { title: string; description: string; icon: ReactNode };

export function EmptyState({ title, description, icon }: EmptyStateProps) {
  return (
    <div className="empty">
      <span className="empty-icon">{icon}</span>
      <b>{title}</b>
      <p>{description}</p>
    </div>
  );
}
