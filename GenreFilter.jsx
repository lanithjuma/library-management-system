import { useEffect, useState } from 'react';
import { getJson } from '../api.js';

export default function GenreFilter({ value, onChange }) {
  const [genres, setGenres] = useState([]);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    const controller = new AbortController();
    getJson('/genres', { signal: controller.signal })
      .then(setGenres)
      .catch((err) => {
        if (err.name !== 'AbortError') setFailed(true);
      });
    return () => controller.abort();
  }, []);

  return (
    <label className="field">
      <span>Genre</span>
      <select value={value} onChange={(e) => onChange(e.target.value)}>
        <option value="">{failed ? 'Genres unavailable' : 'All genres'}</option>
        {genres.map((g) => (
          <option key={g.id} value={g.id}>
            {g.name}
          </option>
        ))}
      </select>
    </label>
  );
}
