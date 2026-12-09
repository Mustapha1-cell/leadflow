import type { ChangeEvent } from 'react';
import { Field } from './Field';

type MoneyInputProps = {
  id: string;
  name: string;
  label: string;
  value?: number;
  error?: string;
  onValueChange: (value: number | undefined) => void;
};

function formatInteger(value: number | undefined) {
  return value === undefined ? '' : Math.round(value).toLocaleString('en-NG');
}

export function MoneyInput({ id, name, label, value, error, onValueChange }: MoneyInputProps) {
  const handleChange = (event: ChangeEvent<HTMLInputElement>) => {
    const raw = event.target.value.replace(/\D/g, '');
    onValueChange(raw ? Number(raw) : undefined);
  };

  return (
    <Field id={id} name={name} label={label} error={error}>
      <div className="money-input">
        <span aria-hidden="true">₦</span>
        <input
          id={id}
          name={name}
          className={`input ${error ? 'invalid' : ''}`}
          type="text"
          inputMode="numeric"
          autoComplete="off"
          value={formatInteger(value)}
          aria-invalid={Boolean(error)}
          aria-describedby={error ? `${id}-error` : undefined}
          onChange={handleChange}
        />
      </div>
    </Field>
  );
}
