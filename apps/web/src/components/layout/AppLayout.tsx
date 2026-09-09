// TODO: page shell — top nav + role-based sidebar. Wrap route elements in routes.tsx
// with <AppLayout>{page}</AppLayout> once nav/sidebar content is designed.
import { ReactNode } from 'react';

export function AppLayout({ children }: { children: ReactNode }) {
  return <div>{children}</div>;
}
