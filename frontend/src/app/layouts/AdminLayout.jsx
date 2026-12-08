import { useState } from 'react';
import { Link, NavLink, Outlet } from 'react-router-dom';
import { useSelector } from 'react-redux';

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
  { to: '/admin/reports', label: 'Reports' },
  { to: '/admin/content', label: 'Content' },
  { to: '/admin/settings', label: 'Settings' },
  { to: '/admin/audit', label: 'Audit log' },
  { to: '/admin/staff', label: 'Staff & permissions', superOnly: true },
];

export default function AdminLayout() {
  const user = useSelector((s) => s.auth.user);
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const isSuper =
    user?.roles?.includes('super_admin') ||
    user?.adminSecurity?.adminTier === 'super_admin';

  return (
    <div className="min-h-screen flex flex-col bg-[#F6F1E7] text-[#1C2230] md:flex-row">
      <header className="flex items-center justify-between bg-[#1F2F5C] px-4 py-3 text-white md:hidden">
        <button
          type="button"
          onClick={() => setSidebarOpen((v) => !v)}
          className="min-h-[44px] rounded-[8px] bg-[#3B5B92] px-3 text-sm font-medium text-white"
        >
          Menu
        </button>
        <Link to="/admin" className="font-heading text-lg font-semibold text-white">
          Sabawyan Admin
        </Link>
        <Link to="/" className="inline-flex min-h-[44px] items-center text-xs text-[#E3E9F4]">
          Store
        </Link>
      </header>

      <aside
        className={`${
          sidebarOpen ? 'block' : 'hidden'
        } w-full shrink-0 bg-[#1F2F5C] p-4 text-white md:flex md:w-60 md:flex-col md:justify-between`}
      >
        <div>
          <Link
            to="/admin"
            className="hidden min-h-[44px] items-center px-2 font-heading text-xl font-semibold text-white md:flex"
          >
            Sabawyan Admin
          </Link>
          <p className="mb-4 px-2 text-xs text-[#E3E9F4]">
            {isSuper ? 'Super Admin' : 'Staff Admin'}
          </p>
          <nav aria-label="Admin navigation" className="space-y-1">
            {ADMIN_NAV.filter((i) => !i.superOnly || isSuper).map((item) => (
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
            to="/"
            className="flex min-h-[44px] items-center rounded-[8px] px-3 text-[#E3E9F4] hover:bg-[#3B5B92]/50"
          >
            Back to Storefront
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
