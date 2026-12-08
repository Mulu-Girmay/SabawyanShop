import { useState } from 'react';
import { Link, NavLink, Outlet } from 'react-router-dom';
import { useSelector } from 'react-redux';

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

export default function SellerLayout() {
  const user = useSelector((s) => s.auth.user);
  const [sidebarOpen, setSidebarOpen] = useState(false);

  return (
    <div className="min-h-screen flex flex-col bg-[#F6F1E7] text-[#1C2230] md:flex-row">
      {/* Mobile top bar */}
      <header className="flex items-center justify-between bg-[#1F2F5C] px-4 py-3 text-white md:hidden">
        <button
          type="button"
          onClick={() => setSidebarOpen((v) => !v)}
          className="min-h-[44px] rounded-[8px] bg-[#3B5B92] px-3 text-sm font-medium text-white"
        >
          Menu
        </button>
        <Link to="/seller" className="font-heading text-lg font-semibold text-white">
          Sabawyan Seller
        </Link>
        <Link to="/shop" className="inline-flex min-h-[44px] items-center text-xs text-[#E3E9F4]">
          Store
        </Link>
      </header>

      {/* Indigo left sidebar */}
      <aside
        className={`${
          sidebarOpen ? 'block' : 'hidden'
        } w-full shrink-0 bg-[#1F2F5C] p-4 text-white md:flex md:w-60 md:flex-col md:justify-between`}
      >
        <div>
          <Link
            to="/seller"
            className="hidden min-h-[44px] items-center px-2 font-heading text-xl font-semibold text-white md:flex"
          >
            Sabawyan Seller
          </Link>
          <p className="mb-4 px-2 text-xs text-[#E3E9F4]">
            {user?.sellerProfile?.shopName || user?.fullName}
          </p>
          <nav aria-label="Seller navigation" className="space-y-1">
            {SELLER_NAV.map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.end}
                onClick={() => setSidebarOpen(false)}
                className={({ isActive }) =>
                  `flex min-h-[44px] items-center rounded-[8px] px-3 text-sm font-medium ${
                    isActive
                      ? 'bg-[#3B5B92] text-white'
                      : 'text-[#E3E9F4] hover:bg-[#3B5B92]/50 hover:text-white'
                  }`
                }
              >
                {item.label}
              </NavLink>
            ))}
          </nav>
        </div>

        <div className="mt-6 border-t border-[#3B5B92] pt-4 text-xs">
          <Link
            to="/account/orders"
            className="flex min-h-[44px] items-center rounded-[8px] px-3 text-[#E3E9F4] hover:bg-[#3B5B92]/50"
          >
            Switch to Buyer Account
          </Link>
          <Link
            to="/shop"
            className="flex min-h-[44px] items-center rounded-[8px] px-3 text-[#E3E9F4] hover:bg-[#3B5B92]/50"
          >
            View Marketplace
          </Link>
        </div>
      </aside>

      <main className="min-w-0 flex-1 p-4 sm:p-8">
        <div className="mx-auto max-w-6xl">
          <Outlet />
        </div>
      </main>
    </div>
  );
}
