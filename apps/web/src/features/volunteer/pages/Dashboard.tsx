// Volunteer home — availability toggle + link to tasks.
import { useState } from 'react';
import { Link } from 'react-router-dom';
import { apiClient } from '../../../services/api-client';

export default function Dashboard() {
  const [isAvailable, setIsAvailable] = useState(true);

  const toggleAvailability = async () => {
    const next = !isAvailable;
    await apiClient.patch('/volunteers/availability', { isAvailable: next });
    setIsAvailable(next);
  };

  return (
    <div>
      <h1>Volunteer Dashboard</h1>
      <button onClick={toggleAvailability}>{isAvailable ? 'Go unavailable' : 'Go available'}</button>
      <Link to="/volunteer/tasks">My tasks</Link>
    </div>
  );
}
