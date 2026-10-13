import { ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { useAuth, AuthUser } from '../../app/auth-context';
import { LogIn, ShieldAlert } from 'lucide-react';

interface PortalGuardProps {
  children: ReactNode;
  requiredRole: AuthUser['role'];
  portalName: string;
}

export function PortalGuard({ children, requiredRole, portalName }: PortalGuardProps) {
  const { user, loading } = useAuth();

  if (loading) {
    return (
      <section role="status" className="max-w-xl mx-auto my-12 rounded-3xl border border-slate-200 bg-white p-8 text-center shadow-sm">
        <p className="text-sm text-slate-600">Verifying your sign-in…</p>
      </section>
    );
  }

  if (user?.role === requiredRole) {
    return <>{children}</>;
  }

  return (
    <section className="max-w-xl mx-auto my-12 rounded-3xl border border-amber-200 bg-white p-8 text-center shadow-sm">
      <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-2xl bg-amber-100 text-amber-700">
        <ShieldAlert className="h-6 w-6" />
      </div>
      <h1 className="text-2xl font-extrabold text-slate-900">Portal access required</h1>
      <p className="mt-2 text-sm leading-6 text-slate-600">
        {user
          ? `Your account does not have access to the ${portalName}. Sign in with an account for this portal to continue.`
          : `Sign in with an account for the ${portalName} to continue.`}
      </p>
      <Link
        to={`/login?portal=${requiredRole}`}
        className="mt-6 inline-flex items-center justify-center gap-2 rounded-xl bg-brand-600 px-5 py-3 text-sm font-bold text-white transition hover:bg-brand-700"
      >
        <LogIn className="h-4 w-4" />
        Sign in to {portalName}
      </Link>
      <p className="mt-4 text-xs text-slate-500">
        Looking for public surplus food?{' '}
        <Link to="/marketplace" className="font-semibold text-brand-600 hover:underline">
          Visit the marketplace
        </Link>
      </p>
    </section>
  );
}
