import { Outlet } from 'react-router-dom';
import { useSelector } from 'react-redux';
import Sidebar from '../../shared/components/Sidebar';
import DashboardTopBar from '../../shared/components/DashboardTopBar';
import FloatingChatButton from '../../shared/components/FloatingChatButton';

const SELLER_NAV = [
  { to: '/seller', label: 'Dashboard', end: true },
  { to: '/seller/listings', label: 'Listings' },
  { to: '/seller/orders', label: 'Orders' },
  { to: '/seller/rentals', label: 'Rentals' },
  { to: '/seller/custom', label: 'Custom requests' },
  { to: '/seller/messages', label: 'Messages' },
  { to: '/seller/fees', label: 'Fee ledger' },
  { to: '/seller/contacts', label: 'Contacts' },
  { to: '/seller/reviews', label: 'Reviews' },
  { to: '/seller/settings', label: 'Shop settings' },
  { to: '/seller/notifications', label: 'Notifications' },
  { to: '/seller/disputes', label: 'Disputes' },
];

const FOOTER_LINKS = [
  { to: '/shop', label: 'Public Storefront' },
];

export default function SellerLayout() {
  const user = useSelector((s) => s.auth.user);

  return (
    <div className="min-h-screen flex flex-col bg-[#F6F1E7] text-[#1C2230] md:flex-row">
      <Sidebar
        title="Sabawyan Seller"
        subtitle={user?.sellerProfile?.shopName || user?.fullName}
        homeTo="/seller"
        storeTo="/shop"
        storeLabel="Store"
        navItems={SELLER_NAV}
        footerLinks={FOOTER_LINKS}
        ariaLabel="Seller navigation"
      />
      <main className="min-w-0 flex-1 p-3 pb-20 sm:p-4 md:pb-16">
        <div className="w-full max-w-7xl">
          <DashboardTopBar
            title={user?.sellerProfile?.shopName || 'Seller Dashboard'}
            notificationsTo="/seller/notifications"
          />
          <Outlet />
        </div>
      </main>
      <FloatingChatButton to="/seller/messages" label="Messages" />
    </div>
  );
}
