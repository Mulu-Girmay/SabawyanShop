import { useState } from 'react';
import { Link, NavLink, Outlet } from 'react-router-dom';
import { useSelector } from 'react-redux';
import ThemeToggle from '../../shared/components/ThemeToggle';
import MobileBottomNav from '../../shared/components/MobileBottomNav';
import LogoutButton from '../../shared/components/LogoutButton';
import FloatingChatButton from '../../shared/components/FloatingChatButton';
import NotificationBell from '../../shared/components/NotificationBell';
import HamburgerIcon from '../../shared/components/HamburgerIcon';

const ACCOUNT_NAV = [
  { to: '/account/orders', label: 'My orders' },
  { to: '/account/rentals', label: 'My rentals' },
  { to: '/account/custom', label: 'Custom requests' },
  { to: '/messages', label: 'Messages' },
  { to: '/notifications', label: 'Notifications' },
  { to: '/account/wishlist', label: 'Wishlist' },
  { to: '/account/disputes', label: 'My disputes' },
  { to: '/account/profile', label: 'Profile & settings' },
  { to: '/cart', label: 'Cart' },
  { to: '/seller/apply', label: 'Sell with us' },
];

export default function AccountLayout() {
  const user = useSelector((s) => s.auth.user);
  const [navOpen, setNavOpen] = useState(false);

  return (
    <div className="min-h-screen flex flex-col bg-[#F6F1E7] text-[#1C2230]">
      <header className="sticky top-0 z-30 bg-white">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-3 px-4 py-3">
          <div className="flex items-center gap-3">
            <button
              type="button"
              aria-expanded={navOpen}
              aria-label="Toggle account menu"
              onClick={() => setNavOpen((v) => !v)}
              className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-[8px] border border-[#DDD6C5] text-[#1C2230] md:hidden"
            >
              <HamburgerIcon open={navOpen} />
            </button>
            <Link
              to="/"
              aria-label="Sabawyan home"
              className="inline-flex min-h-[44px] items-center font-heading text-xl font-bold tracking-wide text-[#1F2F5C]"
            >
              SB
            </Link>
            <Link to="/shop" className="hidden min-h-[44px] items-center text-sm text-[#4A4F5B] hover:text-[#1F2F5C] sm:inline-flex">
              Catalog
            </Link>
          </div>

          <div className="flex items-center gap-2 text-sm">
            <span className="hidden text-[#4A4F5B] sm:inline">{user?.fullName || user?.username}</span>
            <NotificationBell to="/notifications" />
            <ThemeToggle />
            {user?.isAdmin && (
              <Link
                to="/admin"
                className="inline-flex min-h-[44px] items-center rounded-[8px] bg-[#E3E9F4] px-3 text-xs font-semibold text-[#1F2F5C]"
              >
                Admin
              </Link>
            )}
            <LogoutButton />
          </div>
        </div>
      </header>

      <div className="mx-auto grid w-full max-w-7xl flex-1 grid-cols-1 gap-3 px-4 py-4 pb-20 md:grid-cols-[220px_1fr] md:gap-4 md:pb-4">
        {navOpen && (
          <button
            type="button"
            aria-label="Close account menu"
            onClick={() => setNavOpen(false)}
            className="fixed inset-0 z-40 bg-black/20 md:hidden"
          />
        )}
        <aside
          className={`${
            navOpen
              ? 'fixed left-4 top-[68px] z-50 block max-h-[75vh] w-60 max-w-[78vw] overflow-y-auto shadow-xl'
              : 'hidden'
          } h-fit rounded-[12px] border border-[#DDD6C5] bg-white p-3 md:static md:block md:max-h-none md:w-auto md:shadow-none`}
        >
          <nav aria-label="Account navigation" className="space-y-1">
            {ACCOUNT_NAV.map((item) => {
              const isSellerApply = item.to === '/seller/apply';
              const isApprovedSeller = user?.sellerProfile?.verificationStatus === 'approved';
              const to = isSellerApply && isApprovedSeller ? '/seller' : item.to;
              const label = isSellerApply && isApprovedSeller ? 'Seller dashboard' : item.label;
              return (
                <NavLink
                  key={to}
                  to={to}
                  onClick={() => setNavOpen(false)}
                  className={({ isActive }) =>
                    `flex min-h-[44px] items-center rounded-[8px] px-3 text-sm font-medium ${
                      isActive
                        ? 'bg-[#1F2F5C] text-white'
                        : 'text-[#1C2230] hover:bg-[#EDE5D4]'
                    }`
                  }
                >
                  {label}
                </NavLink>
              );
            })}
          </nav>
        </aside>
        <main className="min-w-0">
          <Outlet />
        </main>
      </div>
      <FloatingChatButton to="/messages" label="Messages" />
      <MobileBottomNav />
    </div>
  );
}
