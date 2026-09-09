// TODO: add AuthProvider once useAuth.ts persists a real logged-in session (context,
// not just localStorage), and a NotificationProvider that opens the notifications
// socket namespace once on login.
import { ReactNode } from 'react';

export function AppProviders({ children }: { children: ReactNode }) {
  return <>{children}</>;
}
