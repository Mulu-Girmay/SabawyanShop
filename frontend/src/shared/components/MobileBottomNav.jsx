import { NavLink } from 'react-router-dom';
import { useSelector } from 'react-redux';
import { isStaffRestrictedFromBuying } from '../utils/authRedirect';

function NavIcon({ name }) {
  const cls = 'h-5 w-5';
  if (name === 'home') {
    return (
      <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" className={cls}>
        <path d="M3 10.5 12 3l9 7.5V20a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z" />
      </svg>
    );
  }
  if (name === 'shop') {
    return (
      <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" className={cls}>
        <rect x="3" y="4" width="7" height="7" rx="1.5" />
        <rect x="14" y="4" width="7" height="7" rx="1.5" />
        <rect x="3" y="13" width="7" height="7" rx="1.5" />
        <rect x="14" y="13" width="7" height="7" rx="1.5" />
      </svg>
    );
  }
  if (name === 'cart') {
    return (
      <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" className={cls}>
        <circle cx="9" cy="20" r="1.5" />
        <circle cx="17" cy="20" r="1.5" />
        <path d="M3 4h2l2.4 11.2a1 1 0 0 0 1 .8h9.2a1 1 0 0 0 1-.8L21 8H7" />
      </svg>
    );
  }
  if (name === 'orders') {
    return (
      <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" className={cls}>
        <path d="M6 7h12l1 13H5L6 7Z" />
        <path d="M9 7a3 3 0 0 1 6 0" />
      </svg>
    );
  }
  if (name === 'custom') {
    return (
      <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" className={cls}>
        <path d="M12 3v18M3 12h18" />
      </svg>
    );
  }
  return (
    <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" className={cls}>
      <circle cx="12" cy="8" r="4" />
      <path d="M4 20c1.5-3.5 4.5-5 8-5s6.5 1.5 8 5" />
    </svg>
  );
}

export default function MobileBottomNav() {
  const { token, user } = useSelector((s) => s.auth);
  const cartCount = useSelector((s) => s.cart.items?.length || 0);

  if (token && isStaffRestrictedFromBuying(user)) {
    return null;
  }

  const tabs = token
    ? [
        { to: '/', label: 'Home', icon: 'home', end: true },
        { to: '/shop', label: 'Shop', icon: 'shop' },
        { to: '/cart', label: 'Cart', icon: 'cart', badge: cartCount },
        { to: '/account/orders', label: 'Orders', icon: 'orders' },
        { to: '/account/profile', label: 'Account', icon: 'account' },
      ]
    : [
        { to: '/', label: 'Home', icon: 'home', end: true },
        { to: '/shop', label: 'Shop', icon: 'shop' },
        { to: '/custom/new', label: 'Custom', icon: 'custom' },
        { to: '/login', label: 'Log in', icon: 'account' },
      ];

  return (
    <nav
      aria-label="Mobile bottom navigation"
      className="fixed inset-x-0 bottom-0 z-40 border-t border-[#DDD6C5] bg-white/95 backdrop-blur md:hidden"
    >
      <div className={`mx-auto grid max-w-lg ${tabs.length === 5 ? 'grid-cols-5' : 'grid-cols-4'}`}>
        {tabs.map((tab) => (
          <NavLink
            key={tab.to}
            to={tab.to}
            end={tab.end}
            className={({ isActive }) =>
              `relative flex min-h-[58px] flex-col items-center justify-center gap-0.5 px-1 text-[11px] font-medium transition ${
                isActive ? 'text-[#1F2F5C] font-semibold' : 'text-[#4A4F5B]'
              }`
            }
          >
            <span className="relative">
              <NavIcon name={tab.icon} />
              {tab.badge > 0 && (
                <span className="absolute -right-2 -top-1 inline-flex min-w-[16px] items-center justify-center rounded-full bg-[#1F2F5C] px-1 text-[10px] font-bold leading-4 text-white">
                  {tab.badge}
                </span>
              )}
            </span>
            <span className="truncate">{tab.label}</span>
          </NavLink>
        ))}
      </div>
    </nav>
  );
}
