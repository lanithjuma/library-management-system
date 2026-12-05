import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { getJson, patchJson } from '../api.js';
import { useAuth } from '../context/AuthContext.jsx';

const fmt = (iso) => (iso ? new Date(iso).toLocaleString([], { dateStyle: 'medium', timeStyle: 'short' }) : '—');

export default function MyActivityPage() {
  const { token } = useAuth();
  const [requests, setRequests] = useState([]);
  const [bookings, setBookings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    const controller = new AbortController();
    const opts = { token, signal: controller.signal };
    Promise.all([getJson('/borrow-requests/mine', opts), getJson('/bookings/mine', opts)])
      .then(([r, b]) => {
        setRequests(r);
        setBookings(b);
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
    try {
      const updated = await patchJson(`/bookings/${id}/cancel`, {}, { token });
      setBookings((list) => list.map((b) => (b.id === id ? updated : b)));
    } catch (err) {
      setError(err.message);
    }
  }

  if (loading) return <p className="state" aria-busy="true">Loading…</p>;

  return (
    <section>
      <h1>My activity</h1>
      {error && <p className="state error" role="alert">{error}</p>}

      <h2>Borrow requests</h2>
      {requests.length === 0 ? (
        <p className="state">No requests yet. Add books to your <Link to="/reading-list">reading list</Link>.</p>
      ) : (
        <div className="table-wrap">
          <table className="table">
            <thead>
              <tr><th>Book</th><th>Status</th><th>Due</th><th>Returned</th><th>Fine</th></tr>
            </thead>
            <tbody>
              {requests.map((r) => (
                <tr key={r.id}>
                  <td><Link to={`/books/${r.book.id}`}>{r.book.title}</Link></td>
                  <td><span className={`status ${r.status}`}>{r.status}</span></td>
                  <td>{fmt(r.dueDate)}</td>
                  <td>{fmt(r.returnedAt)}</td>
                  <td>{Number(r.fineAmount) > 0 ? Number(r.fineAmount).toFixed(2) : '—'}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <h2>Space bookings</h2>
      {bookings.length === 0 ? (
        <p className="state">No bookings yet. <Link to="/book-space">Book a space</Link>.</p>
      ) : (
        <div className="table-wrap">
          <table className="table">
            <thead>
              <tr><th>Space</th><th>Start</th><th>End</th><th>Status</th><th /></tr>
            </thead>
            <tbody>
              {bookings.map((b) => (
                <tr key={b.id}>
                  <td>{b.space.name}</td>
                  <td>{fmt(b.startTime)}</td>
                  <td>{fmt(b.endTime)}</td>
                  <td><span className={`status ${b.status}`}>{b.status}</span></td>
                  <td>
                    {b.status === 'CONFIRMED' && new Date(b.endTime) > new Date() && (
                      <button onClick={() => cancel(b.id)}>Cancel</button>
                    )}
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
