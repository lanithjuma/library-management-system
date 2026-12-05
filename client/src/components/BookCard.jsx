import { Link } from 'react-router-dom';

export default function BookCard({ book }) {
  return (
    <Link to={`/books/${book.id}`} className="card">
      <span className="badge">{book.genre?.name ?? 'Uncategorised'}</span>
      <h3>{book.title}</h3>
      <p className="muted">{book.author}</p>
      <p className="small">
        {book.totalCopies} {book.totalCopies === 1 ? 'copy' : 'copies'}
      </p>
    </Link>
  );
}
