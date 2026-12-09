import type { ReactNode, SelectHTMLAttributes } from 'react';
import { Field } from './Field';

type SelectProps = SelectHTMLAttributes<HTMLSelectElement> & {
  id: string;
  name: string;
  label: string;
  helperText?: string;
  error?: string;
  children: ReactNode;
};

export function Select({ id, name, label, helperText, error, children, ...props }: SelectProps) {
  const describedBy = error ? `${id}-error` : helperText ? `${id}-helper` : undefined;
  return (
    <Field id={id} name={name} label={label} helperText={helperText} error={error}>
      <select
        id={id}
        name={name}
        className={`input ${error ? 'invalid' : ''}`}
        aria-invalid={Boolean(error)}
        aria-describedby={describedBy}
        {...props}
      >
        {children}
      </select>
    </Field>
  );
}
