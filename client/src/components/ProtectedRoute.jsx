import { Navigate } from 'react-router-dom';
import { useSelector } from 'react-redux';

export default function ProtectedRoute({ children }) {
  const { userInfo } = useSelector((state) => state.auth);
  if (!userInfo) return <Navigate to="/vhod" replace />;
  return children;
}

export function AdminRoute({ children }) {
  const { userInfo } = useSelector((state) => state.auth);
  if (!userInfo) return <Navigate to="/vhod" replace />;
  if (userInfo.role !== 'admin') return <Navigate to="/" replace />;
  return children;
}
