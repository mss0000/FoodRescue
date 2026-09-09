// TODO: reusable label + input + error-message wrapper, used across CreateDonation,
// Register, RaiseRequirement and other forms to cut down on repeated markup.
import { ReactNode } from 'react';

export function FormField({ label, children, error }: { label: string; children: ReactNode; error?: string }) {
  return (
    <div>
      <label>{label}</label>
      {children}
      {error && <p role="alert">{error}</p>}
    </div>
  );
}
