import { FormEvent, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { apiClient } from '../../../services/api-client';
import { HeartHandshake, KeyRound, Mail } from 'lucide-react';

export default function PasswordReset() {
  const [searchParams] = useSearchParams();
  const [email, setEmail] = useState('');
  const [token, setToken] = useState(searchParams.get('code') || '');
  const [password, setPassword] = useState('');
  const [confirmation, setConfirmation] = useState('');
  const [requestMessage, setRequestMessage] = useState('');
  const [resetMessage, setResetMessage] = useState('');
  const [requestError, setRequestError] = useState('');
  const [resetError, setResetError] = useState('');
  const [requestLoading, setRequestLoading] = useState(false);
  const [resetLoading, setResetLoading] = useState(false);

  const submitRequest = async (event: FormEvent) => {
    event.preventDefault();
    setRequestMessage('');
    setRequestError('');
    setRequestLoading(true);
    try {
      const response = await apiClient.post('/auth/password-reset-requests', { email });
      setRequestMessage(response.data.message);
    } catch (error: any) {
      setRequestError(error?.response?.data?.message || 'Could not submit the reset request. Please try again.');
    } finally {
      setRequestLoading(false);
    }
  };

  const submitReset = async (event: FormEvent) => {
    event.preventDefault();
    setResetMessage('');
    setResetError('');
    if (password !== confirmation) {
      setResetError('The passwords do not match.');
      return;
    }
    setResetLoading(true);
    try {
      const response = await apiClient.post('/auth/reset-password', { token, password });
      setResetMessage(response.data.message);
      setToken('');
      setPassword('');
      setConfirmation('');
    } catch (error: any) {
      setResetError(error?.response?.data?.message || 'The reset code is invalid or expired.');
    } finally {
      setResetLoading(false);
    }
  };

  return (
    <div className="mx-auto my-10 grid max-w-4xl gap-5 md:grid-cols-2">
      <section className="space-y-5 rounded-3xl border border-slate-200 bg-white p-7 shadow-sm">
        <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-brand-100 text-brand-700">
          <Mail className="h-5 w-5" />
        </div>
        <div>
          <h1 className="text-xl font-extrabold text-slate-900">Request password help</h1>
          <p className="mt-1 text-sm leading-6 text-slate-600">
            Public account reset requests are reviewed by the SharePlate administrator. For account privacy, the same confirmation is shown whether or not an eligible account exists.
          </p>
        </div>
        {requestError && <p role="alert" className="rounded-xl border border-rose-200 bg-rose-50 p-3 text-xs text-rose-700">{requestError}</p>}
        {requestMessage && <p role="status" className="rounded-xl border border-emerald-200 bg-emerald-50 p-3 text-xs text-emerald-800">{requestMessage}</p>}
        <form onSubmit={submitRequest} className="space-y-3">
          <label className="block text-xs font-semibold text-slate-700">
            Public account email
            <input
              type="email"
              required
              autoComplete="email"
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              className="mt-1.5 w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm font-normal"
              placeholder="you@example.com"
            />
          </label>
          <button
            type="submit"
            disabled={requestLoading}
            className="w-full rounded-xl bg-brand-600 px-4 py-2.5 text-sm font-bold text-white hover:bg-brand-700 disabled:opacity-60"
          >
            {requestLoading ? 'Submitting…' : 'Submit reset request'}
          </button>
        </form>
      </section>

      <section className="space-y-5 rounded-3xl border border-slate-200 bg-white p-7 shadow-sm">
        <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-amber-100 text-amber-700">
          <KeyRound className="h-5 w-5" />
        </div>
        <div>
          <h2 className="text-xl font-extrabold text-slate-900">Set a new password</h2>
          <p className="mt-1 text-sm leading-6 text-slate-600">
            If your request is approved, the administrator will give you a one-time code. It expires after 30 minutes and can only be used once.
          </p>
        </div>
        {resetError && <p role="alert" className="rounded-xl border border-rose-200 bg-rose-50 p-3 text-xs text-rose-700">{resetError}</p>}
        {resetMessage && (
          <p role="status" className="rounded-xl border border-emerald-200 bg-emerald-50 p-3 text-xs text-emerald-800">
            {resetMessage} <Link to="/login" className="font-bold underline">Sign in</Link>
          </p>
        )}
        <form onSubmit={submitReset} className="space-y-3">
          <label className="block text-xs font-semibold text-slate-700">
            One-time reset code
            <input
              type="text"
              required
              autoComplete="one-time-code"
              value={token}
              onChange={(event) => setToken(event.target.value.trim())}
              className="mt-1.5 w-full rounded-xl border border-slate-300 px-3.5 py-2.5 font-mono text-xs font-normal"
              placeholder="Paste the code from the administrator"
            />
          </label>
          <label className="block text-xs font-semibold text-slate-700">
            New password
            <input
              type="password"
              required
              minLength={12}
              autoComplete="new-password"
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              className="mt-1.5 w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm font-normal"
              placeholder="At least 12 characters"
            />
          </label>
          <label className="block text-xs font-semibold text-slate-700">
            Confirm new password
            <input
              type="password"
              required
              minLength={12}
              autoComplete="new-password"
              value={confirmation}
              onChange={(event) => setConfirmation(event.target.value)}
              className="mt-1.5 w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm font-normal"
              placeholder="Enter the password again"
            />
          </label>
          <p className="text-[11px] text-slate-500">Use 12+ characters with uppercase and lowercase letters and a number.</p>
          <button
            type="submit"
            disabled={resetLoading}
            className="w-full rounded-xl bg-slate-800 px-4 py-2.5 text-sm font-bold text-white hover:bg-slate-900 disabled:opacity-60"
          >
            {resetLoading ? 'Updating password…' : 'Set new password'}
          </button>
        </form>
        <Link to="/login" className="inline-flex items-center gap-2 text-xs font-semibold text-brand-700 hover:underline">
          <HeartHandshake className="h-3.5 w-3.5" /> Back to sign in
        </Link>
      </section>
    </div>
  );
}
