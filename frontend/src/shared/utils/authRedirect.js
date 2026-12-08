export function isAdminUser(user) {
  if (!user) return false;
  const roles = user.roles || [];
  return Boolean(
    user.isAdmin ||
      roles.includes('admin') ||
      roles.includes('super_admin') ||
      roles.includes('staff_admin'),
  );
}

export function isApprovedSellerUser(user) {
  if (!user || isAdminUser(user)) return false;
  const roles = user.roles || [];
  const hasSellerRole = Boolean(user.isSeller || roles.includes('seller'));
  return hasSellerRole && user.sellerProfile?.verificationStatus === 'approved';
}

export function isStaffRestrictedFromBuying(user) {
  return isAdminUser(user) || isApprovedSellerUser(user);
}

export function getDefaultDashboardPath(user, buyerFallback = '/') {
  if (isAdminUser(user)) return '/admin';
  if (isApprovedSellerUser(user)) return '/seller';
  return buyerFallback;
}
