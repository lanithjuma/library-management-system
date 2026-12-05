import { Navigate, Outlet, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';

// Use as a wrapper element:  <ProtectedRoute><Page /></ProtectedRoute>
// or as a layout route:      <Route element={<ProtectedRoute />}> ...child routes... </Route>
// Optional `roles` limits access, e.g. <ProtectedRoute roles={['LIBRARIAN']} />
export default function ProtectedRoute({ children, roles }) {
  const { user, isAuthenticated } = useAuth();
  const location = useLocation();

  if (!isAuthenticated) {
    // Remember where they were headed so Login can send them back.
    return <Navigate to="/login" replace state={{ from: location }} />;
  }

  if (roles && !roles.includes(user.role)) {
    return <p className="state error">You don’t have permission to view this page.</p>;
  }

  return children ?? <Outlet />;
}
