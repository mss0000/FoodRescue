// FR13/FR19 — inventory list, with expiring-soon filter.
import { useEffect, useState } from 'react';
import { inventoryService } from '../../../services/inventory.service';

export default function Inventory() {
  const [items, setItems] = useState<any[]>([]);

  useEffect(() => {
    inventoryService.listAvailable().then(setItems).catch(() => {});
  }, []);

  return (
    <div>
      <h1>Inventory</h1>
      {/* TODO: "expiring within 2 hours" quick filter -> inventoryService.listExpiringWithin(120) */}
      <ul>
        {items.map((i) => (
          <li key={i.id}>Remaining: {i.remainingQuantity} — expires {new Date(i.expiryAt).toLocaleString()}</li>
        ))}
      </ul>
    </div>
  );
}
