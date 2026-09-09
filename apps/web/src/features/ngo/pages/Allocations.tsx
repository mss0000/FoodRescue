// FR10 — create allocations from inventory to organisations, view engine suggestions.
import { useState } from 'react';
import { apiClient } from '../../../services/api-client';

export default function Allocations() {
  const [inventoryItemId, setInventoryItemId] = useState('');
  const [organisationId, setOrganisationId] = useState('');
  const [quantity, setQuantity] = useState('');
  const [suggestions, setSuggestions] = useState<any[]>([]);

  const loadSuggestions = async () => {
    const r = await apiClient.get(`/allocations/suggest/${inventoryItemId}`);
    setSuggestions(r.data);
  };

  const createAllocation = async () => {
    await apiClient.post('/allocations', { inventoryItemId, organisationId, quantity: Number(quantity) });
    // TODO: refresh inventory + allocations list after creating
  };

  return (
    <div>
      <h1>Allocations</h1>
      <input placeholder="Inventory item id" value={inventoryItemId} onChange={(e) => setInventoryItemId(e.target.value)} />
      <button onClick={loadSuggestions}>Get suggested organisations</button>
      <ul>
        {suggestions.map((s) => (
          <li key={s.organisation.id}>{s.organisation.name} — score {s.score}</li>
        ))}
      </ul>
      <input placeholder="Organisation id" value={organisationId} onChange={(e) => setOrganisationId(e.target.value)} />
      <input placeholder="Quantity" type="number" value={quantity} onChange={(e) => setQuantity(e.target.value)} />
      <button onClick={createAllocation}>Allocate</button>
    </div>
  );
}
