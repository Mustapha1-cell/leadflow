import { Input, type InputProps } from './Input';

type DatePickerProps = Omit<InputProps, 'type'>;

export function DatePicker(props: DatePickerProps) {
  return <Input type="date" {...props} />;
}
