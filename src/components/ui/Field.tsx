import type { ReactNode } from 'react';
import { AlertCircle, CheckCircle2 } from 'lucide-react';

type FieldProps = {
  id: string;
  name: string;
  label: string;
  helperText?: string;
  error?: string;
  success?: string;
  children: ReactNode;
};

export function Field({ id, name, label, helperText, error, success, children }: FieldProps) {
  return (
    <div className="field" data-field-name={name}>
      <label htmlFor={id}>{label}</label>
      {children}
      {error && (
        <small id={`${id}-error`} className="field-message error">
          <AlertCircle size={14} aria-hidden="true" />
          {error}
        </small>
      )}
      {success && (
        <small id={`${id}-success`} className="field-message success">
          <CheckCircle2 size={14} aria-hidden="true" />
          {success}
        </small>
      )}
      {!error && !success && helperText && (
        <small id={`${id}-helper`} className="field-message helper">
          {helperText}
        </small>
      )}
    </div>
  );
}
