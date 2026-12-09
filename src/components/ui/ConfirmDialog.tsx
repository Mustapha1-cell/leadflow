import { AlertTriangle } from 'lucide-react';
import { Button } from './Button';
import { Modal } from './Modal';

type ConfirmDialogProps = {
  onClose: () => void;
  onConfirm?: () => void;
  destructive?: boolean;
  title?: string;
  message?: string;
  confirmLabel?: string;
  cancelLabel?: string;
  secondaryLabel?: string;
  onSecondary?: () => void;
};

export function ConfirmDialog({
  onClose,
  onConfirm,
  destructive = false,
  title,
  message,
  confirmLabel,
  cancelLabel = 'Cancel',
  secondaryLabel,
  onSecondary,
}: ConfirmDialogProps) {
  return (
    <Modal
      title={title ?? (destructive ? 'Delete this lead?' : 'Confirm action')}
      onClose={onClose}
    >
      <div className="confirm-copy">
        <AlertTriangle size={20} />
        <p>
          {message ??
            (destructive
              ? 'This removes the lead and its activity from this demo.'
              : 'This is a demo confirmation dialog.')}
        </p>
      </div>
      <div className="row end">
        {secondaryLabel && onSecondary ? (
          <Button variant="ghost" onClick={onSecondary}>
            {secondaryLabel}
          </Button>
        ) : (
          <Button variant="ghost" onClick={onClose}>
            {cancelLabel}
          </Button>
        )}
        <Button variant={destructive ? 'danger' : 'primary'} onClick={onConfirm ?? onClose}>
          {confirmLabel ?? (destructive ? 'Delete lead' : 'Confirm')}
        </Button>
      </div>
    </Modal>
  );
}
