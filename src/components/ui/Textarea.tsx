import type { TextareaHTMLAttributes } from 'react';
import { Field } from './Field';

type TextareaProps = TextareaHTMLAttributes<HTMLTextAreaElement> & {
  id: string;
  name: string;
  label: string;
  helperText?: string;
  error?: string;
};

export function Textarea({ id, name, label, helperText, error, ...props }: TextareaProps) {
  const describedBy = error ? `${id}-error` : helperText ? `${id}-helper` : undefined;
  return (
    <Field id={id} name={name} label={label} helperText={helperText} error={error}>
      <textarea
        id={id}
        name={name}
        className={`input textarea ${error ? 'invalid' : ''}`}
        aria-invalid={Boolean(error)}
        aria-describedby={describedBy}
        {...props}
      />
    </Field>
  );
}
