import { useState } from 'react';
import { Link, NavLink, Outlet } from 'react-router-dom';
import { useDispatch, useSelector } from 'react-redux';
import { useI18n } from '../../shared/hooks/useI18n';
import { clearCredentials } from '../../features/auth/slice';

export default function PublicLayout() {
  const dispatch = useDispatch();
  const { user, token } = useSelector((s) => s.auth);
  const cartCount = useSelector((s) => s.cart.items?.length || 0);
  const { language, setLanguage, currency, setCurrency, t } = useI18n();
  const [menuOpen, setMenuOpen] = useState(false);

  const navLinks = [
    { to: '/shop?mode=sale', label: t('nav.buy') },
    { to: '/shop?mode=rent', label: t('nav.rent') },
    { to: '/custom/new', label: t('nav.customOrders') },
    { to: '/seller/apply', label: t('nav.sellWithUs') },
  ];

  return (
    <div className="min-h-screen flex flex-col bg-[#F6F1E7] text-[#1C2230]">
      <header className="sticky top-0 z-30 bg-[#F6F1E7]/95 backdrop-blur">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-3 px-4 py-3">
          <div className="flex items-center gap-3">
            <button
              type="button"
              aria-label="Toggle navigation menu"
              onClick={() => setMenuOpen((v) => !v)}
              className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-[8px] border border-[#DDD6C5] bg-white text-sm font-medium text-[#1C2230] md:hidden"
            >
              Menu
            </button>
            <Link
              to="/"
              className="inline-flex min-h-[44px] items-center font-heading text-xl font-bold text-[#1F2F5C]"
            >
              Sabawyan
            </Link>
          </div>

          <nav aria-label="Main navigation" className="hidden items-center gap-1 md:flex">
            {navLinks.map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                className="inline-flex min-h-[44px] items-center rounded-[8px] px-3 text-sm font-medium text-[#1C2230] hover:bg-[#EDE5D4]"
              >
                {item.label}
              </NavLink>
            ))}
          </nav>

          <div className="flex items-center gap-2">
            <label htmlFor="pub-lang" className="sr-only">Language</label>
            <select
              id="pub-lang"
              value={language}
              onChange={(e) => setLanguage(e.target.value)}
              className="hidden min-h-[44px] rounded-[8px] border border-[#DDD6C5] bg-white px-2.5 text-xs font-medium text-[#1C2230] sm:inline-block"
            >
              <option value="en">EN</option>
              <option value="am">አማርኛ</option>
            </select>

            <label htmlFor="pub-curr" className="sr-only">Currency</label>
            <select
              id="pub-curr"
              value={currency}
              onChange={(e) => setCurrency(e.target.value)}
              className="hidden min-h-[44px] rounded-[8px] border border-[#DDD6C5] bg-white px-2.5 text-xs font-medium text-[#1C2230] sm:inline-block"
            >
              <option value="ETB">ETB</option>
              <option value="USD">USD</option>
              <option value="EUR">EUR</option>
              <option value="GBP">GBP</option>
            </select>

            {token ? (
              <>
                <Link
                  to="/cart"
                  className="inline-flex min-h-[44px] items-center rounded-[8px] border border-[#DDD6C5] bg-white px-3 text-sm font-medium text-[#1C2230] hover:bg-[#EDE5D4]"
                >
                  {t('nav.cart')} ({cartCount})
                </Link>
                <Link
                  to={user?.sellerProfile?.verificationStatus === 'approved' ? '/seller' : '/account/orders'}
                  className="inline-flex min-h-[44px] items-center rounded-[8px] bg-[#1F2F5C] px-3.5 text-sm font-semibold text-white hover:bg-[#3B5B92]"
                >
                  {user?.sellerProfile?.verificationStatus === 'approved' ? 'Dashboard' : t('nav.account')}
                </Link>
                {user?.isAdmin && (
                  <Link
                    to="/admin"
                    className="hidden min-h-[44px] items-center rounded-[8px] bg-[#E3E9F4] px-3 text-sm font-semibold text-[#1F2F5C] sm:inline-flex"
                  >
                    Admin
                  </Link>
                )}
                <button
                  type="button"
                  onClick={() => dispatch(clearCredentials())}
                  className="hidden min-h-[44px] rounded-[8px] px-2.5 text-xs font-medium text-[#4A4F5B] hover:bg-[#EDE5D4] sm:inline-flex sm:items-center"
                >
                  {t('auth.logout')}
                </button>
              </>
            ) : (
              <>
                <Link
                  to="/login"
                  className="inline-flex min-h-[44px] items-center rounded-[8px] border border-[#DDD6C5] bg-white px-3.5 text-sm font-medium text-[#1C2230] hover:bg-[#EDE5D4]"
                >
                  {t('auth.login')}
                </Link>
                <Link
                  to="/register"
                  className="inline-flex min-h-[44px] items-center rounded-[8px] bg-[#1F2F5C] px-4 text-sm font-semibold text-white hover:bg-[#3B5B92]"
                >
                  {t('auth.signUp')}
                </Link>
              </>
            )}
          </div>
        </div>

        {menuOpen && (
          <div className="border-t border-[#DDD6C5] bg-white px-4 py-3 md:hidden">
            <div className="flex flex-col gap-1">
              {navLinks.map((item) => (
                <NavLink
                  key={item.to}
                  to={item.to}
                  onClick={() => setMenuOpen(false)}
                  className="inline-flex min-h-[44px] items-center rounded-[8px] px-3 text-sm font-medium text-[#1C2230] hover:bg-[#EDE5D4]"
                >
                  {item.label}
                </NavLink>
              ))}
              <div className="mt-2 flex gap-2">
                <select
                  aria-label="Mobile language"
                  value={language}
                  onChange={(e) => setLanguage(e.target.value)}
                  className="min-h-[44px] flex-1 rounded-[8px] border border-[#DDD6C5] bg-white px-2.5 text-xs"
                >
                  <option value="en">EN</option>
                  <option value="am">አማርኛ</option>
                </select>
                <select
                  aria-label="Mobile currency"
                  value={currency}
                  onChange={(e) => setCurrency(e.target.value)}
                  className="min-h-[44px] flex-1 rounded-[8px] border border-[#DDD6C5] bg-white px-2.5 text-xs"
                >
                  <option value="ETB">ETB</option>
                  <option value="USD">USD</option>
                  <option value="EUR">EUR</option>
                  <option value="GBP">GBP</option>
                </select>
              </div>
            </div>
          </div>
        )}
      </header>

      <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-6">
        <Outlet />
      </main>

      <footer className="border-t border-[#DDD6C5] bg-white">
        <div className="mx-auto flex max-w-7xl flex-col justify-between gap-4 px-4 py-6 text-xs text-[#4A4F5B] sm:flex-row sm:items-center">
          <p>SabawyanShop — Ethiopian Cultural Marketplace</p>
          <div className="flex flex-wrap gap-4">
            <Link to="/how-it-works" className="inline-flex min-h-[44px] items-center hover:text-[#1F2F5C]">How it works</Link>
            <Link to="/help/rental-policy" className="inline-flex min-h-[44px] items-center hover:text-[#1F2F5C]">Rental policy</Link>
            <Link to="/help/custom-order-policy" className="inline-flex min-h-[44px] items-center hover:text-[#1F2F5C]">Custom policy</Link>
            <Link to="/help/terms" className="inline-flex min-h-[44px] items-center hover:text-[#1F2F5C]">Terms</Link>
            <Link to="/support" className="inline-flex min-h-[44px] items-center hover:text-[#1F2F5C]">Support</Link>
          </div>
        </div>
      </footer>
    </div>
  );
}
