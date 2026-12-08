import { Outlet } from 'react-router-dom';
import { useSelector } from 'react-redux';
import Sidebar from '../../shared/components/Sidebar';
import DashboardTopBar from '../../shared/components/DashboardTopBar';
import FloatingChatButton from '../../shared/components/FloatingChatButton';

const ADMIN_NAV = [
  { to: '/admin', label: 'Dashboard', end: true },
  { to: '/admin/applications', label: 'Applications' },
  { to: '/admin/sellers', label: 'Sellers' },
  { to: '/admin/users', label: 'Users' },
  { to: '/admin/listings', label: 'Listings' },
  { to: '/admin/categories', label: 'Categories' },
  { to: '/admin/orders', label: 'Orders' },
  { to: '/admin/rentals', label: 'Rentals' },
  { to: '/admin/custom', label: 'Custom orders' },
  { to: '/admin/finance', label: 'Finance' },
  { to: '/admin/disputes', label: 'Disputes' },
  { to: '/admin/messages', label: 'Messages' },
  { to: '/admin/notifications', label: 'Notifications' },
  { to: '/admin/reports', label: 'Reports' },
  { to: '/admin/content', label: 'Content' },
  { to: '/admin/settings', label: 'Settings' },
  { to: '/admin/audit', label: 'Audit log' },
  { to: '/admin/staff', label: 'Staff & permissions', superOnly: true },
];

const FOOTER_LINKS = [{ to: '/', label: 'Back to Storefront' }];

export default function AdminLayout() {
  const user = useSelector((s) => s.auth.user);
  const isSuper =
    user?.roles?.includes('super_admin') ||
    user?.adminSecurity?.adminTier === 'super_admin';

  const visibleNav = ADMIN_NAV.filter((i) => !i.superOnly || isSuper);

  return (
    <div className="min-h-screen flex flex-col bg-[#F6F1E7] text-[#1C2230] md:flex-row">
      <Sidebar
        title="Sabawyan Admin"
        subtitle={isSuper ? 'Super Admin' : 'Staff Admin'}
        homeTo="/admin"
        storeTo="/"
        storeLabel="Store"
        navItems={visibleNav}
        footerLinks={FOOTER_LINKS}
        ariaLabel="Admin navigation"
      />
      <main className="min-w-0 flex-1 p-3 pb-20 sm:p-4 md:pb-16">
        <div className="w-full max-w-7xl">
          <DashboardTopBar
            title={isSuper ? 'Super Admin Dashboard' : 'Admin Dashboard'}
            notificationsTo="/admin/notifications"
          />
          <Outlet />
        </div>
      </main>
      <FloatingChatButton to="/admin/messages" label="Messages" />
    </div>
  );
}
