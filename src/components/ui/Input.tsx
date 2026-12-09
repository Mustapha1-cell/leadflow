import type { InputHTMLAttributes } from 'react';
import { Field } from './Field';

export type InputProps = InputHTMLAttributes<HTMLInputElement> & {
  label: string;
  helperText?: string;
  error?: string;
  success?: string;
  className?: string;
};

export function Input({
  id,
  name,
  label,
  helperText,
  error,
  success,
  className = '',
  autoComplete,
  ...props
}: InputProps) {
  const fieldId = id ?? name;
  if (!fieldId || !name) throw new Error('Input requires id and name');
  const describedBy = error
    ? `${fieldId}-error`
    : success
      ? `${fieldId}-success`
      : helperText
        ? `${fieldId}-helper`
        : undefined;

  return (
    <Field
      id={fieldId}
      name={name}
      label={label}
      helperText={helperText}
      error={error}
      success={success}
    >
      <input
        id={fieldId}
        name={name}
        className={`input ${error ? 'invalid' : ''} ${success ? 'valid' : ''} ${className}`.trim()}
        autoComplete={autoComplete ?? 'off'}
        aria-invalid={Boolean(error)}
        aria-describedby={describedBy}
        {...props}
      />
    </Field>
  );
}
