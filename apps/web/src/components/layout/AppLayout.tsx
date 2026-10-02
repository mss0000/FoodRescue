import { ReactNode } from 'react';
import { Navbar } from './Navbar';

export function AppLayout({ children }: { children: ReactNode }) {
  return (
    <div className="min-h-screen bg-slate-50 flex flex-col font-sans text-slate-900">
      <Navbar />
      <main className="flex-1 w-full max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {children}
      </main>
      <footer className="bg-white border-t border-slate-200 py-6 mt-12 text-center text-xs text-slate-500">
        <div className="max-w-7xl mx-auto px-4 flex flex-col sm:flex-row items-center justify-between gap-2">
          <p>© 2026 SharePlate — Food Rescue Network Management System. Promoting zero edible waste.</p>
          <div className="flex gap-4 font-medium text-slate-600">
            <span>Traceability Engine</span>
            <span>•</span>
            <span>Real-time Redistribution</span>
            <span>•</span>
            <span>Beneficiary Impact</span>
          </div>
        </div>
      </footer>
    </div>
  );
}
