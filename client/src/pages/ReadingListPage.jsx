import { useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { postJson } from '../api.js';
import { useReadingList } from '../context/ReadingListContext.jsx';
import { useAuth } from '../context/AuthContext.jsx';

export default function ReadingListPage() {
  const { items, removeBook, clearList } = useReadingList();
  const { isAuthenticated, token } = useAuth();
  const location = useLocation();
  // per-book outcome: { [bookId]: { ok: boolean, text: string } }
  const [results, setResults] = useState({});
  const [busyId, setBusyId] = useState(null);

  async function requestBook(book) {
    setBusyId(book.id);
    try {
      await postJson('/borrow-requests', { bookId: book.id }, { token });
      setResults((r) => ({ ...r, [book.id]: { ok: true, text: 'Requested. See My activity for status.' } }));
    } catch (err) {
      setResults((r) => ({ ...r, [book.id]: { ok: false, text: err.message } }));
    } finally {
      setBusyId(null);
    }
  }

  return (
    <section>
      <h1>My reading list</h1>
      {!isAuthenticated && (
        <p className="muted small">
          Saved on this device. <Link to="/login" state={{ from: location }}>Log in</Link> to add it
          to your account and request books.
        </p>
      )}

      {items.length === 0 ? (
        <p className="state">
          Your list is empty. <Link to="/">Browse the catalog</Link> and add some books.
        </p>
      ) : (
        <>
          <ul className="list">
            {items.map((book) => {
              const result = results[book.id];
              return (
                <li key={book.id} className="list-item">
                  <div>
                    <Link to={`/books/${book.id}`}><strong>{book.title}</strong></Link>
                    <p className="muted small">
                      {book.author}{book.genre ? ` · ${book.genre}` : ''}
                    </p>
                    {result && (
                      <p className={`small ${result.ok ? 'ok' : 'err'}`} role="status">{result.text}</p>
                    )}
                  </div>
                  <div className="row-actions">
                    {isAuthenticated && !result?.ok && (
                      <button className="primary" disabled={busyId === book.id}
                        onClick={() => requestBook(book)}>
                        {busyId === book.id ? 'Requesting…' : 'Request to borrow'}
                      </button>
                    )}
                    <button onClick={() => removeBook(book.id)} aria-label={`Remove ${book.title}`}>
                      Remove
                    </button>
                  </div>
                </li>
              );
            })}
          </ul>
          <button onClick={clearList}>Clear list</button>
        </>
      )}
    </section>
  );
}
