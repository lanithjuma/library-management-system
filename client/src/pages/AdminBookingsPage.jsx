import { useEffect, useState } from 'react';
import { getJson, patchJson } from '../api.js';
import { useAuth } from '../context/AuthContext.jsx';

const fmt = (iso) => new Date(iso).toLocaleString([], { dateStyle: 'medium', timeStyle: 'short' });

export default function AdminBookingsPage() {
  const { token } = useAuth();
  const [rows, setRows] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    const controller = new AbortController();
    getJson('/bookings', { token, signal: controller.signal })
      .then((data) => {
        setRows(data);
        setLoading(false);
      })
      .catch((err) => {
        if (err.name === 'AbortError') return;
        setError(err.message);
        setLoading(false);
      });
    return () => controller.abort();
  }, [token]);

  async function cancel(id) {
    setError(null);
    try {
      const updated = await patchJson(`/bookings/${id}/cancel`, {}, { token });
      setRows((list) => list.map((b) => (b.id === id ? updated : b)));
    } catch (err) {
      setError(err.message);
    }
  }

  return (
    <section>
      <h1>All bookings</h1>
      {error && <p className="state error" role="alert">{error}</p>}
      {loading && <p className="state" aria-busy="true">Loading…</p>}
      {!loading && !error && rows.length === 0 && <p className="state">No bookings yet.</p>}

      {rows.length > 0 && (
        <div className="table-wrap">
          <table className="table">
            <thead>
              <tr><th>Space</th><th>Patron</th><th>Start</th><th>End</th><th>Status</th><th /></tr>
            </thead>
            <tbody>
              {rows.map((b) => (
                <tr key={b.id}>
                  <td>{b.space.name}</td>
                  <td>{b.user.name}<br /><span className="muted small">{b.user.email}</span></td>
                  <td>{fmt(b.startTime)}</td>
                  <td>{fmt(b.endTime)}</td>
                  <td><span className={`status ${b.status}`}>{b.status}</span></td>
                  <td>
                    {b.status === 'CONFIRMED' && <button onClick={() => cancel(b.id)}>Cancel</button>}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}
