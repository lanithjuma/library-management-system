import { useEffect, useState } from 'react';
import { getJson, patchJson } from '../api.js';
import { useAuth } from '../context/AuthContext.jsx';

const STATUSES = ['PENDING', 'APPROVED', 'REJECTED', 'RETURNED'];
const fmt = (iso) => (iso ? new Date(iso).toLocaleString([], { dateStyle: 'medium', timeStyle: 'short' }) : '—');

export default function AdminBorrowRequestsPage() {
  const { token } = useAuth();
  const [filter, setFilter] = useState('PENDING');
  const [rows, setRows] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [busyId, setBusyId] = useState(null);

  useEffect(() => {
    const controller = new AbortController();
    setLoading(true);
    setError(null);
    const query = filter ? `?status=${filter}` : '';
    getJson(`/borrow-requests${query}`, { token, signal: controller.signal })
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
  }, [filter, token]);

  async function changeStatus(id, status) {
    setBusyId(id);
    setError(null);
    try {
      const updated = await patchJson(`/borrow-requests/${id}`, { status }, { token });
      // keep the row only if it still matches the active filter
      setRows((list) =>
        list.flatMap((r) => (r.id !== id ? [r] : filter && updated.status !== filter ? [] : [updated])),
      );
    } catch (err) {
      setError(err.message);
    } finally {
      setBusyId(null);
    }
  }

  return (
    <section>
      <h1>Borrow requests</h1>
      <div className="toolbar">
        <label className="field">
          <span>Status</span>
          <select value={filter} onChange={(e) => setFilter(e.target.value)}>
            <option value="">All</option>
            {STATUSES.map((s) => <option key={s} value={s}>{s}</option>)}
          </select>
        </label>
      </div>

      {error && <p className="state error" role="alert">{error}</p>}
      {loading && <p className="state" aria-busy="true">Loading…</p>}
      {!loading && rows.length === 0 && <p className="state">No requests{filter ? ` with status ${filter}` : ''}.</p>}

      {!loading && rows.length > 0 && (
        <div className="table-wrap">
          <table className="table">
            <thead>
              <tr>
                <th>Book</th><th>Patron</th><th>Status</th><th>Requested</th>
                <th>Due</th><th>Returned</th><th>Fine</th><th />
              </tr>
            </thead>
            <tbody>
              {rows.map((r) => (
                <tr key={r.id}>
                  <td>{r.book.title}<br /><span className="muted small">{r.book.author}</span></td>
                  <td>{r.user.name}<br /><span className="muted small">{r.user.email}</span></td>
                  <td><span className={`status ${r.status}`}>{r.status}</span></td>
                  <td>{fmt(r.requestedAt)}</td>
                  <td>{fmt(r.dueDate)}</td>
                  <td>{fmt(r.returnedAt)}</td>
                  <td>{Number(r.fineAmount) > 0 ? Number(r.fineAmount).toFixed(2) : '—'}</td>
                  <td className="row-actions">
                    {r.status === 'PENDING' && (
                      <>
                        <button className="primary" disabled={busyId === r.id}
                          onClick={() => changeStatus(r.id, 'APPROVED')}>Approve</button>
                        <button disabled={busyId === r.id}
                          onClick={() => changeStatus(r.id, 'REJECTED')}>Reject</button>
                      </>
                    )}
                    {r.status === 'APPROVED' && (
                      <button disabled={busyId === r.id}
                        onClick={() => changeStatus(r.id, 'RETURNED')}>Mark returned</button>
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
