import { Navigate } from 'react-router-dom';
import { useSelector } from 'react-redux';

export default function RequireRole({ role, children }) {
  const { user, twoFactorVerified, twoFactorPendingToken } = useSelector((s) => s.auth);
  if (!user) return <Navigate to="/login" replace />;

  const roles = user.roles || [];

  if (role === 'seller') {
    const isSeller = user.isSeller || roles.includes('seller');
    const isApproved = user.sellerProfile?.verificationStatus === 'approved' || user.isAdmin;
    if (!isSeller || !isApproved) {
      return <Navigate to="/seller/apply" replace />;
    }
    return <>{children}</>;
  }

  if (role === 'admin') {
    const isAdmin =
      user.isAdmin ||
      roles.includes('admin') ||
      roles.includes('super_admin') ||
      roles.includes('staff_admin');
    if (!isAdmin) return <Navigate to="/" replace />;
    if (twoFactorPendingToken || (user.adminSecurity?.twoFactorEnabled && !twoFactorVerified)) {
      return <Navigate to="/login" replace />;
    }
    return <>{children}</>;
  }

  if (role === 'super_admin') {
    const isSuper =
      roles.includes('super_admin') ||
      user.adminSecurity?.adminTier === 'super_admin';
    if (!isSuper) return <Navigate to="/admin" replace />;
    return <>{children}</>;
  }

  if (!roles.includes(role)) return <Navigate to="/" replace />;
  return <>{children}</>;
}
