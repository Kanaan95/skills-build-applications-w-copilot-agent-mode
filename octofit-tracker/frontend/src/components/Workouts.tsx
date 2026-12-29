import { useEffect, useState } from 'react';
import { getJson } from '../api/client.js';

type Suggestion = { title: string; reason: string };

export default function Workouts() {
  const [suggestions, setSuggestions] = useState<Suggestion[]>();
  const [error, setError] = useState('');

  useEffect(() => {
    getJson<{ suggestions: Suggestion[] }>('/api/workouts/suggestions/mona%40example.com')
      .then((data) => setSuggestions(data.suggestions))
      .catch(() => setError('Unable to load workout suggestions'));
  }, []);

  return (
    <section className="card h-100">
      <div className="card-body">
        <h2 className="h4">Workout suggestions</h2>
        {error && <div role="alert" className="alert alert-danger">{error}</div>}
        {!error && suggestions === undefined && <p role="status">Loading workout suggestions...</p>}
        {!error && suggestions?.length === 0 && <p>No workout suggestions found.</p>}
        {!error && suggestions && suggestions.length > 0 && (
          <ul className="list-group">
            {suggestions.map((suggestion, index) => (
              <li className="list-group-item" key={index}>
                <strong>{suggestion.title}</strong>
                {suggestion.reason && <span> - {suggestion.reason}</span>}
              </li>
            ))}
          </ul>
        )}
      </div>
    </section>
  );
}
