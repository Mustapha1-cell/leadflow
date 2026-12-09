import type { InputHTMLAttributes } from 'react';
import { Search } from 'lucide-react';

type SearchInputProps = InputHTMLAttributes<HTMLInputElement> & {
  id: string;
  name: string;
  label?: string;
};

export function SearchInput({ id, name, label = 'Search', ...props }: SearchInputProps) {
  return (
    <label className="searchbox" htmlFor={id}>
      <Search size={17} aria-hidden="true" />
      <span className="sr-only">{label}</span>
      <input id={id} name={name} autoComplete="off" placeholder="Search leads…" {...props} />
    </label>
  );
}
