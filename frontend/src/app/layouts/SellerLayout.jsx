import { Link, NavLink, Outlet } from 'react-router-dom';
import { useSelector } from 'react-redux';

const SELLER_NAV = [
  { to: '/seller', label: 'Dashboard', end: true },
  { to: '/seller/listings', label: 'Listings' },
  { to: '/seller/orders', label: 'Orders' },
  { to: '/seller/rentals', label: 'Rentals' },
  { to: '/seller/custom', label: 'Custom Requests' },
  { to: '/seller/contacts', label: 'Designer & Tailor Contacts' },
  { to: '/seller/fees', label: 'Fee Ledger' },
  { to: '/seller/reviews', label: 'Reviews' },
  { to: '/seller/settings', label: 'Shop Settings' },
  { to: '/messages', label: 'Messages' },
  { to: '/notifications', label: 'Notifications' },
  { to: '/account/disputes', label: 'Disputes' },
];

export default function SellerLayout() {
  const user = useSelector((s) => s.auth.user);

  return (
    <div className="min-h-screen bg-stone-50 text-stone-900">
      <header className="border-b border-stone-200 bg-emerald-950 text-white">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-3">
          <div className="flex items-center gap-4">
            <Link to="/seller" className="font-bold text-amber-300">
              SabawyanShop Seller Hub
            </Link>
            <span className="text-xs text-emerald-200">
              {user?.sellerProfile?.shopName || user?.fullName}
            </span>
          </div>
          <div className="flex items-center gap-3 text-sm">
            <Link to="/shop" className="text-emerald-100 hover:text-white">Marketplace</Link>
            <Link to="/account/orders" className="text-emerald-100 hover:text-white">Buyer Account</Link>
          </div>
        </div>
      </header>

      <div className="mx-auto grid max-w-7xl grid-cols-1 gap-6 px-4 py-6 md:grid-cols-[230px_1fr]">
        <aside className="space-y-1 rounded-xl border border-stone-200 bg-white p-3 h-fit">
          {SELLER_NAV.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.end}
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
