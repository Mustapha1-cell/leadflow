import { AlertCircle, CheckCircle2, Undo2, X } from 'lucide-react';
import { IconButton } from './IconButton';

type ToastProps = {
  message: string;
  kind?: 'success' | 'error';
  undo?: () => void;
  onClose?: () => void;
};

export function Toast({ message, kind = 'success', undo, onClose }: ToastProps) {
  const Icon = kind === 'success' ? CheckCircle2 : AlertCircle;
  return (
    <div className={`toast ${kind}`} role="status">
      <Icon size={18} />
      <span>{message}</span>
      {undo && (
        <button className="toast-undo" onClick={undo}>
          <Undo2 size={15} />
          Undo
        </button>
      )}
      {onClose && (
        <IconButton label="Dismiss notification" onClick={onClose}>
          <X size={16} />
        </IconButton>
      )}
    </div>
  );
}
