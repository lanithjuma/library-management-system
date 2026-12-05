import { Navigate, Outlet, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';

// Wrapper:  <ProtectedRoute><Page /></ProtectedRoute>
// Layout:   <Route element={<ProtectedRoute />}> ...child routes... </Route>
// Optional: <ProtectedRoute roles={['LIBRARIAN']}> limits the page to those roles.
export default function ProtectedRoute({ children, roles }) {
  const { token, user } = useAuth();
  const location = useLocation();

  if (!token) {
    // Remember where they were headed so Login can send them back.
    return <Navigate to="/login" replace state={{ from: location }} />;
  }

  if (roles && !roles.includes(user?.role)) {
    return <p className="state error">You don’t have permission to view this page.</p>;
  }

  return children ?? <Outlet />;
}
