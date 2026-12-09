import type { ReactNode } from 'react';
import { X } from 'lucide-react';
import { IconButton } from './IconButton';

type ModalProps = { title: string; children: ReactNode; onClose: () => void; className?: string };

export function Modal({ title, children, onClose, className = '' }: ModalProps) {
  return (
    <div
      className="scrim"
      onMouseDown={(event) => event.target === event.currentTarget && onClose()}
    >
      <div className={`modal ${className}`} role="dialog" aria-modal="true" aria-label={title}>
        <header>
          <b>{title}</b>
          <IconButton label="Close" onClick={onClose}>
            <X size={18} />
          </IconButton>
        </header>
        {children}
      </div>
    </div>
  );
}
