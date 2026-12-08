import { Link, NavLink, Outlet } from 'react-router-dom';
import { useDispatch, useSelector } from 'react-redux';
import { clearCredentials } from '../../features/auth/slice';

const NAV_ITEMS = [
  { to: '/account/orders', label: 'My Orders' },
  { to: '/account/rentals', label: 'My Rentals' },
  { to: '/account/custom', label: 'Custom Requests' },
  { to: '/messages', label: 'Messages' },
  { to: '/notifications', label: 'Notifications' },
  { to: '/account/wishlist', label: 'Wishlist' },
  { to: '/account/disputes', label: 'My Disputes' },
  { to: '/account/profile', label: 'Profile & Settings' },
  { to: '/cart', label: 'Cart' },
  { to: '/seller/apply', label: 'Become a Seller' },
];

export default function AccountLayout() {
  const dispatch = useDispatch();
  const user = useSelector((s) => s.auth.user);

  return (
    <div className="min-h-screen bg-stone-50 text-stone-900">
      <header className="border-b border-stone-200 bg-white">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-3">
          <div className="flex items-center gap-4">
            <Link to="/" className="font-bold text-emerald-900">SabawyanShop</Link>
            <Link to="/shop" className="text-sm text-stone-600 hover:text-emerald-800">Browse Catalog</Link>
          </div>
          <div className="flex items-center gap-3 text-sm">
            <span className="text-stone-600">{user?.fullName || user?.username}</span>
            {user?.sellerProfile?.verificationStatus === 'approved' && (
              <Link to="/seller" className="rounded bg-amber-100 px-2.5 py-1 text-xs font-medium text-amber-900">
                Seller Hub
              </Link>
            )}
            <button
              type="button"
              onClick={() => dispatch(clearCredentials())}
              className="rounded px-2.5 py-1 text-xs text-stone-600 hover:bg-stone-100"
            >
              Logout
            </button>
          </div>
        </div>
      </header>

      <div className="mx-auto grid max-w-7xl grid-cols-1 gap-6 px-4 py-6 md:grid-cols-[220px_1fr]">
        <aside className="space-y-1 rounded-xl border border-stone-200 bg-white p-3 h-fit">
          {NAV_ITEMS.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              className={({ isActive }) =>
                `block rounded-lg px-3 py-2 text-sm font-medium ${
                  isActive ? 'bg-emerald-800 text-white' : 'text-stone-700 hover:bg-stone-100'
                }`
              }
            >
              {item.label}
            </NavLink>
          ))}
        </aside>
        <main className="min-w-0">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
