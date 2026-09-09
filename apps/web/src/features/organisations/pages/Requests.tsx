// FR11 — organisation raises a food request.
import { FormEvent, useState } from 'react';
import { apiClient } from '../../../services/api-client';

export default function Requests() {
  const [form, setForm] = useState({ quantity: '', requiredBy: '', specialNotes: '' });
  const organisationId = 'TODO-org-id'; // TODO: from logged-in ORG_REPRESENTATIVE profile

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    await apiClient.post(`/organisations/${organisationId}/requirements`, {
      quantity: Number(form.quantity),
      requiredBy: form.requiredBy || undefined,
      specialNotes: form.specialNotes || undefined,
    });
  };

  return (
    <form onSubmit={handleSubmit}>
      <h1>Raise a Requirement</h1>
      <input placeholder="Quantity" type="number" value={form.quantity} onChange={(e) => setForm({ ...form, quantity: e.target.value })} />
      <input type="datetime-local" value={form.requiredBy} onChange={(e) => setForm({ ...form, requiredBy: e.target.value })} />
      <textarea placeholder="Special requirements" value={form.specialNotes} onChange={(e) => setForm({ ...form, specialNotes: e.target.value })} />
      <button type="submit">Submit request</button>
    </form>
  );
}
