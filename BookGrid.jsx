import { useEffect, useState } from 'react';
import { getJson } from '../api.js';
import BookCard from './BookCard.jsx';

const PAGE_SIZE = 12;

export default function BookGrid({ genreId, search, sortBy, page, onPageChange }) {
  const [books, setBooks] = useState([]);
  const [meta, setMeta] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    const controller = new AbortController();
    const params = new URLSearchParams({ page, limit: PAGE_SIZE, sortBy });
    if (genreId) params.set('genreId', genreId);
    if (search) params.set('search', search);

    setLoading(true);
    setError(null);

    getJson(`/books?${params}`, { signal: controller.signal })
      .then((res) => {
        setBooks(res.data);
        setMeta(res.meta);
        setLoading(false);
      })
      .catch((err) => {
        if (err.name === 'AbortError') return; // a newer request replaced this one
        setError(err.message);
        setLoading(false);
      });

    return () => controller.abort();
  }, [genreId, search, sortBy, page, reloadKey]);

  if (loading) {
    return (
      <div className="grid" aria-busy="true" aria-label="Loading books">
        {Array.from({ length: PAGE_SIZE }, (_, i) => (
          <div key={i} className="card skeleton" />
        ))}
      </div>
    );
  }

  if (error) {
    return (
      <div className="state error" role="alert">
        <p>Couldn’t load books: {error}</p>
        <button onClick={() => setReloadKey((k) => k + 1)}>Try again</button>
      </div>
    );
  }

  if (books.length === 0) {
    return (
      <p className="state">
        No books found{search ? ` for “${search}”` : ''}. Try a different search or genre.
      </p>
    );
  }

  return (
    <>
      <p className="muted small">
        {meta.total} {meta.total === 1 ? 'book' : 'books'}
      </p>
      <div className="grid">
        {books.map((book) => (
          <BookCard key={book.id} book={book} />
        ))}
      </div>
      {meta.totalPages > 1 && (
        <nav className="pager">
          <button disabled={page <= 1} onClick={() => onPageChange(page - 1)}>
            ← Previous
          </button>
          <span>
            Page {meta.page} of {meta.totalPages}
          </span>
          <button disabled={page >= meta.totalPages} onClick={() => onPageChange(page + 1)}>
            Next →
          </button>
        </nav>
      )}
    </>
  );
}
