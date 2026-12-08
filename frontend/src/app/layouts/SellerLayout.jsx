import { Outlet } from 'react-router-dom';
import { useSelector } from 'react-redux';
import Sidebar from '../../shared/components/Sidebar';

const SELLER_NAV = [
  { to: '/seller', label: 'Dashboard', end: true },
  { to: '/seller/listings', label: 'Listings' },
  { to: '/seller/orders', label: 'Orders' },
  { to: '/seller/rentals', label: 'Rentals' },
  { to: '/seller/custom', label: 'Custom requests' },
  { to: '/messages', label: 'Messages' },
  { to: '/seller/fees', label: 'Fee ledger' },
  { to: '/seller/contacts', label: 'Contacts' },
  { to: '/seller/reviews', label: 'Reviews' },
  { to: '/seller/settings', label: 'Shop settings' },
  { to: '/notifications', label: 'Notifications' },
  { to: '/account/disputes', label: 'Disputes' },
];

const BUYER_NAV = [
  { to: '/account/orders', label: 'My orders' },
  { to: '/account/rentals', label: 'My rentals' },
  { to: '/account/custom', label: 'My custom requests' },
  { to: '/account/wishlist', label: 'Wishlist' },
  { to: '/account/profile', label: 'Profile & settings' },
  { to: '/cart', label: 'Cart' },
];

const FOOTER_LINKS = [
  { to: '/shop', label: 'View Marketplace' },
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
        secondaryTitle="Buyer & Account"
        secondaryNavItems={BUYER_NAV}
        footerLinks={FOOTER_LINKS}
        ariaLabel="Seller navigation"
      />
      <main className="min-w-0 flex-1 p-3 sm:p-4">
        <div className="w-full max-w-7xl">
          <Outlet />
        </div>
      </main>
    </div>
  );
}
