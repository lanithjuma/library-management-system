import { Link, NavLink } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';
import { useReadingList } from '../context/ReadingListContext.jsx';

export default function Navbar() {
  const { user, isAuthenticated, logout } = useAuth();
  const { count } = useReadingList();

  return (
    <header className="site-header">
      <Link to="/" className="brand">📚 Library Catalog</Link>
      <nav className="nav">
        <NavLink to="/reading-list">
          Reading list
          <span className="count" aria-label={`${count} books in your reading list`}>{count}</span>
        </NavLink>
        <NavLink to="/book-space">Book a space</NavLink>
        {isAuthenticated && <NavLink to="/my-activity">My activity</NavLink>}
        {user?.role === 'LIBRARIAN' && (
          <>
            <NavLink to="/admin/borrow-requests">Requests</NavLink>
            <NavLink to="/admin/bookings">Bookings</NavLink>
          </>
        )}
        {isAuthenticated ? (
          <>
            <span className="muted small">{user?.email}</span>
            <button onClick={logout}>Log out</button>
          </>
        ) : (
          <>
            <NavLink to="/login">Log in</NavLink>
            <NavLink to="/register">Register</NavLink>
          </>
        )}
      </nav>
    </header>
  );
}
