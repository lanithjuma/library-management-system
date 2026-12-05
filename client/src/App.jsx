import { Link, Route, Routes } from 'react-router-dom';
import HomePage from './pages/HomePage.jsx';
import BookDetail from './pages/BookDetail.jsx';
import LoginPage from './pages/LoginPage.jsx';
import RegisterPage from './pages/RegisterPage.jsx';
import ReadingListPage from './pages/ReadingListPage.jsx';
import SpaceBookingPage from './pages/SpaceBookingPage.jsx';
import MyActivityPage from './pages/MyActivityPage.jsx';
import AdminBorrowRequestsPage from './pages/AdminBorrowRequestsPage.jsx';
import AdminBookingsPage from './pages/AdminBookingsPage.jsx';
import Navbar from './components/Navbar.jsx';
import ProtectedRoute from './components/ProtectedRoute.jsx';
import { ReadingListProvider } from './context/ReadingListContext.jsx';

export default function App() {
  return (
    <ReadingListProvider>
      <Navbar />
      <main className="container">
        <Routes>
          <Route path="/" element={<HomePage />} />
          <Route path="/books/:id" element={<BookDetail />} />
          <Route path="/reading-list" element={<ReadingListPage />} />
          <Route path="/login" element={<LoginPage />} />
          <Route path="/register" element={<RegisterPage />} />

          {/* Logged-in users */}
          <Route element={<ProtectedRoute />}>
            <Route path="/book-space" element={<SpaceBookingPage />} />
            <Route path="/my-activity" element={<MyActivityPage />} />
          </Route>

          {/* Librarians only */}
          <Route element={<ProtectedRoute roles={['LIBRARIAN']} />}>
            <Route path="/admin/borrow-requests" element={<AdminBorrowRequestsPage />} />
            <Route path="/admin/bookings" element={<AdminBookingsPage />} />
          </Route>

          <Route
            path="*"
            element={
              <p className="state">
                Page not found. <Link to="/">Back to catalog</Link>
              </p>
            }
          />
        </Routes>
      </main>
    </ReadingListProvider>
  );
}
