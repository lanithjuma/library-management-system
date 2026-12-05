import { useEffect, useState } from 'react';
import { Link, useLocation, useParams } from 'react-router-dom';
import { getJson } from '../api.js';
import { useAuth } from '../context/AuthContext.jsx';
import { useReadingList } from '../context/ReadingListContext.jsx';

export default function BookDetail() {
  const { id } = useParams();
  const location = useLocation();
  const { isAuthenticated } = useAuth();
  const { addBook, removeBook, isInList } = useReadingList();

  const [book, setBook] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    const controller = new AbortController();
    setLoading(true);
    setError(null);

    getJson(`/books/${id}`, { signal: controller.signal })
      .then((data) => {
        setBook(data);
        setLoading(false);
      })
      .catch((err) => {
        if (err.name === 'AbortError') return;
        setError(err.status === 404 ? 'not-found' : err.message);
        setLoading(false);
      });

    return () => controller.abort();
  }, [id]);

  return (
    <article>
      <Link to="/" className="back">← Back to catalog</Link>

      {loading && (
        <div aria-busy="true">
          <div className="skeleton line wide" />
          <div className="skeleton line" />
          <div className="skeleton line" />
        </div>
      )}

      {error === 'not-found' && <p className="state">We couldn’t find that book.</p>}
      {error && error !== 'not-found' && (
        <p className="state error" role="alert">Couldn’t load this book: {error}</p>
      )}

      {book && (
        <>
          <h1>{book.title}</h1>
          <p className="muted">by {book.author}</p>

          <div className="actions">
            {isInList(book.id) ? (
              <button onClick={() => removeBook(book.id)}>✓ On your list · Remove</button>
            ) : (
              <button className="primary" onClick={() => addBook(book)}>
                + Add to reading list
              </button>
            )}
            {!isAuthenticated && (
              <p className="muted small">
                Saved on this device. <Link to="/login" state={{ from: location }}>Log in</Link> to
                keep your list with your account.
              </p>
            )}
          </div>

          <dl className="details">
            <dt>Genre</dt>
            <dd>{book.genre?.name ?? 'Uncategorised'}</dd>
            <dt>ISBN</dt>
            <dd>{book.isbn}</dd>
            <dt>Copies</dt>
            <dd>{book.totalCopies}</dd>
            <dt>Added</dt>
            <dd>{new Date(book.createdAt).toLocaleDateString()}</dd>
          </dl>
        </>
      )}
    </article>
  );
}
