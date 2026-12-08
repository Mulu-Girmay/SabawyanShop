import { Navigate } from 'react-router-dom';
import { useSelector } from 'react-redux';
import { isAdminUser, isApprovedSellerUser } from '../../shared/utils/authRedirect';

export default function RequireRole({ role, children }) {
  const { user, twoFactorVerified, twoFactorPendingToken } = useSelector((s) => s.auth);
  if (!user) return <Navigate to="/login" replace />;

  const roles = user.roles || [];

  if (role === 'buyer') {
    if (isAdminUser(user)) return <Navigate to="/admin" replace />;
    if (isApprovedSellerUser(user)) return <Navigate to="/seller" replace />;
    return <>{children}</>;
  }

  if (role === 'seller') {
    if (isAdminUser(user)) return <Navigate to="/admin" replace />;
    const isSeller = user.isSeller || roles.includes('seller');
    const isApproved = user.sellerProfile?.verificationStatus === 'approved';
    if (!isSeller || !isApproved) {
      return <Navigate to="/seller/apply" replace />;
    }
    return <>{children}</>;
  }

  if (role === 'admin') {
    if (!isAdminUser(user)) return <Navigate to="/" replace />;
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
