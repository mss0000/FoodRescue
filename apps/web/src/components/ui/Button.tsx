// TODO: shared Button — variants (primary/secondary/danger), loading state, disabled styles.
import { ButtonHTMLAttributes } from 'react';

export function Button(props: ButtonHTMLAttributes<HTMLButtonElement>) {
  return <button {...props} />;
}
