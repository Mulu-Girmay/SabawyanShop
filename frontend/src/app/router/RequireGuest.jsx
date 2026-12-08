import { Navigate } from 'react-router-dom';
import { useSelector } from 'react-redux';

export default function RequireGuest({ children }) {
  const token = useSelector((s) => s.auth.token);
  if (token) return <Navigate to="/" replace />;
  return <>{children}</>;
}
