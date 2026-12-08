import { Navigate } from 'react-router-dom';
import { useSelector } from 'react-redux';
import { getDefaultDashboardPath } from '../../shared/utils/authRedirect';

export default function RequireGuest({ children }) {
  const { token, user, twoFactorPendingToken } = useSelector((s) => s.auth);
  if (token && !twoFactorPendingToken) {
    return <Navigate to={getDefaultDashboardPath(user, '/')} replace />;
  }
  return <>{children}</>;
}
