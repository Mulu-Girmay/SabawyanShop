import { useState } from 'react';
import { Link, NavLink, Outlet } from 'react-router-dom';
import { useSelector } from 'react-redux';
import { useI18n } from '../../shared/hooks/useI18n';
import {
  getDefaultDashboardPath,
  isAdminUser,
  isApprovedSellerUser,
  isStaffRestrictedFromBuying,
} from '../../shared/utils/authRedirect';
import ThemeToggle from '../../shared/components/ThemeToggle';
import MobileBottomNav from '../../shared/components/MobileBottomNav';
import LogoutButton from '../../shared/components/LogoutButton';
import FloatingChatButton from '../../shared/components/FloatingChatButton';
import NotificationBell from '../../shared/components/NotificationBell';
import HamburgerIcon from '../../shared/components/HamburgerIcon';

export default function PublicLayout() {
  const { user, token } = useSelector((s) => s.auth);
  const cartCount = useSelector((s) => s.cart.items?.length || 0);
  const { language, setLanguage, currency, setCurrency, t } = useI18n();
  const [menuOpen, setMenuOpen] = useState(false);

  const restrictedToStorefront = isStaffRestrictedFromBuying(user);
  const dashboardPath = getDefaultDashboardPath(user, '/account/orders');
  const notificationsPath = isAdminUser(user)
    ? '/admin/notifications'
    : isApprovedSellerUser(user)
      ? '/seller/notifications'
      : '/notifications';

  const navLinks = restrictedToStorefront
    ? [
        { to: '/shop?mode=sale', label: t('nav.buy') },
        { to: '/shop?mode=rent', label: t('nav.rent') },
      ]
    : [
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
              aria-expanded={menuOpen}
              aria-label="Toggle navigation menu"
              onClick={() => setMenuOpen((v) => !v)}
              className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-[8px] border border-[#DDD6C5] bg-white text-[#1C2230] md:hidden"
            >
              <HamburgerIcon open={menuOpen} />
            </button>
            <Link
              to="/"
              aria-label="Sabawyan home"
              className="inline-flex min-h-[44px] items-center font-heading text-xl font-bold tracking-wide text-[#1F2F5C]"
            >
              SB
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
            {token && <NotificationBell to={notificationsPath} />}
            <ThemeToggle />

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
                {!restrictedToStorefront && (
                  <Link
                    to="/cart"
                    className="hidden min-h-[44px] items-center rounded-[8px] border border-[#DDD6C5] bg-white px-3 text-sm font-medium text-[#1C2230] hover:bg-[#EDE5D4] sm:inline-flex"
                  >
                    {t('nav.cart')} ({cartCount})
                  </Link>
                )}
                <Link
                  to={dashboardPath}
                  className={`${
                    restrictedToStorefront ? 'inline-flex' : 'hidden md:inline-flex'
                  } min-h-[44px] items-center rounded-[8px] bg-[#1F2F5C] px-3.5 text-sm font-semibold text-white hover:bg-[#3B5B92]`}
                >
                  {restrictedToStorefront
                    ? isAdminUser(user)
                      ? 'Admin Dashboard'
                      : 'Dashboard'
                    : t('nav.account')}
                </Link>
                <LogoutButton variant="ghost" label={t('auth.logout')} className="hidden sm:inline-flex" />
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

      </header>

      {menuOpen && (
        <>
          <button
            type="button"
            aria-label="Close navigation menu"
            onClick={() => setMenuOpen(false)}
            className="fixed inset-0 z-40 bg-black/20 md:hidden"
          />
          <div className="fixed left-4 top-[68px] z-50 max-h-[75vh] w-60 max-w-[78vw] overflow-y-auto rounded-[12px] border border-[#DDD6C5] bg-white p-3 shadow-xl md:hidden">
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
              {token && !restrictedToStorefront && (
                <>
                  <div className="my-1 border-t border-[#DDD6C5]" />
                  <NavLink
                    to="/account/rentals"
                    onClick={() => setMenuOpen(false)}
                    className="inline-flex min-h-[44px] items-center rounded-[8px] px-3 text-sm font-medium text-[#1C2230] hover:bg-[#EDE5D4]"
                  >
                    My rentals
                  </NavLink>
                  <NavLink
                    to="/account/custom"
                    onClick={() => setMenuOpen(false)}
                    className="inline-flex min-h-[44px] items-center rounded-[8px] px-3 text-sm font-medium text-[#1C2230] hover:bg-[#EDE5D4]"
                  >
                    Custom requests
                  </NavLink>
                  <NavLink
                    to="/account/wishlist"
                    onClick={() => setMenuOpen(false)}
                    className="inline-flex min-h-[44px] items-center rounded-[8px] px-3 text-sm font-medium text-[#1C2230] hover:bg-[#EDE5D4]"
                  >
                    Wishlist
                  </NavLink>
                  <NavLink
                    to="/account/disputes"
                    onClick={() => setMenuOpen(false)}
                    className="inline-flex min-h-[44px] items-center rounded-[8px] px-3 text-sm font-medium text-[#1C2230] hover:bg-[#EDE5D4]"
                  >
                    My disputes
                  </NavLink>
                  <NavLink
                    to="/account/profile"
                    onClick={() => setMenuOpen(false)}
                    className="inline-flex min-h-[44px] items-center rounded-[8px] px-3 text-sm font-medium text-[#1C2230] hover:bg-[#EDE5D4]"
                  >
                    Profile & settings
                  </NavLink>
                  <div className="pt-1 sm:hidden">
                    <LogoutButton variant="ghost" label={t('auth.logout')} className="w-full justify-start" />
                  </div>
                </>
              )}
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
        </>
      )}

      <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-6 pb-20 md:pb-6">
        <Outlet />
      </main>

      <footer className="border-t border-[#DDD6C5] bg-white pb-16 md:pb-0">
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
      <FloatingChatButton
        to={
          isAdminUser(user)
            ? '/admin/messages'
            : isApprovedSellerUser(user)
              ? '/seller/messages'
              : '/messages'
        }
        label="Messages"
      />
      <MobileBottomNav />
    </div>
  );
}
