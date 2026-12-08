import { Navigate } from 'react-router-dom';
import { useSelector } from 'react-redux';

export default function RequireRole({ role, children }) {
  const user = useSelector((s) => s.auth.user);
  if (!user?.roles?.includes(role)) return <Navigate to="/" replace />;
  return <>{children}</>;
}
