// FR14 — publish leftover surplus after allocation.
import { FormEvent, useState } from 'react';
import { marketplaceService } from '../../../services/marketplace.service';

export default function Marketplace() {
  const [form, setForm] = useState({ inventoryItemId: '', mode: 'FREE' as 'FREE' | 'LOW_COST', pricePerUnit: '', quantity: '', availableUntil: '' });

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    await marketplaceService.publish({
      inventoryItemId: form.inventoryItemId,
      mode: form.mode,
      pricePerUnit: form.mode === 'LOW_COST' ? Number(form.pricePerUnit) : undefined,
      quantity: Number(form.quantity),
      availableUntil: form.availableUntil,
    });
  };

  return (
    <form onSubmit={handleSubmit}>
      <h1>Publish Surplus</h1>
      <input placeholder="Inventory item id" value={form.inventoryItemId} onChange={(e) => setForm({ ...form, inventoryItemId: e.target.value })} />
      <select value={form.mode} onChange={(e) => setForm({ ...form, mode: e.target.value as any })}>
        <option value="FREE">Free</option>
        <option value="LOW_COST">Low cost</option>
      </select>
      {form.mode === 'LOW_COST' && (
        <input placeholder="Price per unit" type="number" value={form.pricePerUnit} onChange={(e) => setForm({ ...form, pricePerUnit: e.target.value })} />
      )}
      <input placeholder="Quantity" type="number" value={form.quantity} onChange={(e) => setForm({ ...form, quantity: e.target.value })} />
      <input type="datetime-local" value={form.availableUntil} onChange={(e) => setForm({ ...form, availableUntil: e.target.value })} />
      <button type="submit">Publish</button>
    </form>
  );
}
