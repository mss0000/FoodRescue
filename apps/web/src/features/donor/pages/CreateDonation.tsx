// FR3 — donation creation form.
// TODO: image upload via /uploads (uploads.module.ts) and a MapView picker for pickup coords.
import { FormEvent, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { donationService } from '../../../services/donation.service';

export default function CreateDonation() {
  const [form, setForm] = useState({
    foodName: '', category: '', quantity: '', unit: '', foodType: 'VEG' as 'VEG' | 'NON_VEG',
    availableFrom: '', expiryAt: '', pickupAddress: '', notes: '',
  });
  const navigate = useNavigate();

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    await donationService.create({ ...form, quantity: Number(form.quantity) });
    navigate('/donor/donations');
  };

  return (
    <form onSubmit={handleSubmit}>
      <h1>New Donation</h1>
      <input placeholder="Food name" value={form.foodName} onChange={(e) => setForm({ ...form, foodName: e.target.value })} />
      <input placeholder="Category" value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })} />
      <input placeholder="Quantity" type="number" value={form.quantity} onChange={(e) => setForm({ ...form, quantity: e.target.value })} />
      <input placeholder="Unit (kg / meals)" value={form.unit} onChange={(e) => setForm({ ...form, unit: e.target.value })} />
      <select value={form.foodType} onChange={(e) => setForm({ ...form, foodType: e.target.value as any })}>
        <option value="VEG">Vegetarian</option>
        <option value="NON_VEG">Non-Vegetarian</option>
      </select>
      <input type="datetime-local" value={form.availableFrom} onChange={(e) => setForm({ ...form, availableFrom: e.target.value })} />
      <input type="datetime-local" value={form.expiryAt} onChange={(e) => setForm({ ...form, expiryAt: e.target.value })} />
      <input placeholder="Pickup address" value={form.pickupAddress} onChange={(e) => setForm({ ...form, pickupAddress: e.target.value })} />
      <textarea placeholder="Notes" value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })} />
      {/* TODO: image upload input(s) */}
      <button type="submit">Submit donation</button>
    </form>
  );
}
