// TODO: shared Select wrapper for enum-driven dropdowns (role, foodType, status, etc.)
import { SelectHTMLAttributes } from 'react';

export function Select(props: SelectHTMLAttributes<HTMLSelectElement>) {
  return <select {...props} />;
}
