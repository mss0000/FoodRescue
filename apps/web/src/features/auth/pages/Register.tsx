// FR1 — shared registration fields. TODO: branch UI by role (donor/volunteer/org each
// need extra fields — call donors/volunteers/organisations "create profile" endpoints
// right after this succeeds).
import { FormEvent, useState } from 'react';
import { useAuth } from '../../../hooks/useAuth';
import { USER_ROLES } from '../../../lib/constants';

export default function Register() {
  const [form, setForm] = useState({ name: '', email: '', phone: '', password: '', role: USER_ROLES.DONOR as string });
  const { register, loading } = useAuth();

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    await register(form);
    // TODO: redirect based on role, then prompt for role-specific profile fields
  };

  return (
    <form onSubmit={handleSubmit}>
      <h1>Register</h1>
      <input placeholder="Name" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
      <input placeholder="Email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} />
      <input placeholder="Phone" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} />
      <input placeholder="Password" type="password" value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} />
      <select value={form.role} onChange={(e) => setForm({ ...form, role: e.target.value })}>
        {Object.values(USER_ROLES).map((r) => <option key={r} value={r}>{r}</option>)}
      </select>
      <button type="submit" disabled={loading}>Create account</button>
    </form>
  );
}
