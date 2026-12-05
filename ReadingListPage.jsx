import { Link } from 'react-router-dom';
import { useReadingList } from '../context/ReadingListContext.jsx';

export default function ReadingListPage() {
  const { items, removeBook, clearList } = useReadingList();

  return (
    <section>
      <h1>My reading list</h1>

      {items.length === 0 ? (
        <p className="state">
          Your list is empty. <Link to="/">Browse the catalog</Link> and add some books.
        </p>
      ) : (
        <>
          <ul className="list">
            {items.map((book) => (
              <li key={book.id} className="list-item">
                <div>
                  <Link to={`/books/${book.id}`}><strong>{book.title}</strong></Link>
                  <p className="muted small">
                    {book.author}{book.genre ? ` · ${book.genre}` : ''}
                  </p>
                </div>
                <button onClick={() => removeBook(book.id)} aria-label={`Remove ${book.title}`}>
                  Remove
                </button>
              </li>
            ))}
          </ul>
          <button onClick={clearList}>Clear list</button>
        </>
      )}
    </section>
  );
}
