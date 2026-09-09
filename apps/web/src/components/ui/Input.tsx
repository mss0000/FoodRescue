// TODO: shared Input — label, error message, consistent spacing/border per design pass.
import { InputHTMLAttributes } from 'react';

export function Input(props: InputHTMLAttributes<HTMLInputElement>) {
  return <input {...props} />;
}
