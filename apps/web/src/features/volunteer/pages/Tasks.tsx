// FR7/FR12 — current pickup/delivery tasks.
// TODO: no "my tasks" endpoint yet — add GET /logistics/tasks/mine filtered by
// VolunteerAssignment.volunteerId once auth->profile lookup exists on the backend.
import { Link } from 'react-router-dom';
import { useEffect, useState } from 'react';

export default function Tasks() {
  const [tasks, setTasks] = useState<any[]>([]);

  useEffect(() => {
    // placeholder — wire up once backend endpoint exists
  }, []);

  return (
    <div>
      <h1>My Tasks</h1>
      <ul>
        {tasks.map((t) => <li key={t.id}><Link to={`/volunteer/tasks/${t.id}`}>{t.type}: {t.status}</Link></li>)}
      </ul>
    </div>
  );
}
