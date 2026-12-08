import { Link, NavLink, Outlet } from 'react-router-dom';
import { useSelector } from 'react-redux';

const ADMIN_NAV = [
  { to: '/admin', label: 'Dashboard', end: true },
  { to: '/admin/applications', label: 'Seller Applications' },
  { to: '/admin/sellers', label: 'Sellers' },
  { to: '/admin/users', label: 'Users' },
  { to: '/admin/listings', label: 'Listings Moderation' },
  { to: '/admin/categories', label: 'Categories & Culture' },
  { to: '/admin/orders', label: 'Orders' },
  { to: '/admin/rentals', label: 'Rentals' },
  { to: '/admin/custom', label: 'Custom Orders' },
  { to: '/admin/finance', label: 'Finance & Fees' },
  { to: '/admin/disputes', label: 'Disputes' },
  { to: '/admin/reports', label: 'Reports' },
  { to: '/admin/content', label: 'Content & Collections' },
  { to: '/admin/settings', label: 'Platform Settings' },
  { to: '/admin/audit', label: 'Audit Log' },
  { to: '/admin/staff', label: 'Staff & Permissions', superOnly: true },
];

export default function AdminLayout() {
  const user = useSelector((s) => s.auth.user);
  const isSuper =
    user?.roles?.includes('super_admin') ||
    user?.adminSecurity?.adminTier === 'super_admin';

  return (
    <div className="min-h-screen bg-stone-100 text-stone-900">
      <header className="border-b border-stone-800 bg-stone-900 text-white">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-3">
          <div className="flex items-center gap-3">
            <Link to="/admin" className="font-bold text-amber-300">SabawyanShop Admin</Link>
            <span className="rounded bg-stone-800 px-2 py-0.5 text-xs text-stone-300">
              {isSuper ? 'Super Admin' : 'Staff Admin'}
            </span>
          </div>
          <Link to="/" className="text-sm text-stone-300 hover:text-white">
            Back to Storefront
          </Link>
        </div>
      </header>

      <div className="mx-auto grid max-w-7xl grid-cols-1 gap-6 px-4 py-6 md:grid-cols-[230px_1fr]">
        <aside className="space-y-1 rounded-xl border border-stone-200 bg-white p-3 h-fit">
          {ADMIN_NAV.filter((i) => !i.superOnly || isSuper).map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.end}
              className={({ isActive }) =>
                `block rounded-lg px-3 py-2 text-sm font-medium ${
                  isActive ? 'bg-stone-900 text-white' : 'text-stone-700 hover:bg-stone-100'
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
