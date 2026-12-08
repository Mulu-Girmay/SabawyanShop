import { Link, NavLink, Outlet } from 'react-router-dom';
import { useDispatch, useSelector } from 'react-redux';
import { useI18n } from '../providers/I18nProvider';
import { clearCredentials } from '../../features/auth/slice';

export default function PublicLayout() {
  const dispatch = useDispatch();
  const { user, token } = useSelector((s) => s.auth);
  const cartCount = useSelector((s) => s.cart.items?.length || 0);
  const unreadNotifs = useSelector((s) => s.notifications.unreadCount || 0);
  const { language, setLanguage, currency, setCurrency, t } = useI18n();

  return (
    <div className="min-h-screen flex flex-col bg-stone-50 text-stone-900">
      <header className="sticky top-0 z-30 border-b border-stone-200 bg-white/95 backdrop-blur">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-3 px-4 py-3">
          <div className="flex items-center gap-6">
            <Link to="/" className="flex items-center gap-2 text-lg font-bold text-emerald-900">
              <span className="inline-flex h-8 w-8 items-center justify-center rounded-lg bg-emerald-800 text-amber-300 text-sm">
                ሰ
              </span>
              <span>{t('brand')}</span>
            </Link>
            <nav className="hidden items-center gap-4 text-sm font-medium text-stone-700 md:flex">
              <NavLink to="/shop" className="hover:text-emerald-800">{t('nav.shop')}</NavLink>
              <NavLink to="/how-it-works" className="hover:text-emerald-800">{t('nav.howItWorks')}</NavLink>
              <NavLink to="/help/faq" className="hover:text-emerald-800">Help</NavLink>
              <NavLink to="/support" className="hover:text-emerald-800">{t('nav.support')}</NavLink>
            </nav>
          </div>

          <div className="flex flex-wrap items-center gap-2 text-sm">
            <select
              aria-label="Language"
              value={language}
              onChange={(e) => setLanguage(e.target.value)}
              className="rounded-lg border border-stone-300 bg-white px-2 py-1 text-xs"
            >
              <option value="en">EN</option>
              <option value="am">አማርኛ</option>
              <option value="om">Afaan Oromoo</option>
              <option value="ti">ትግርኛ</option>
            </select>
            <select
              aria-label="Currency"
              value={currency}
              onChange={(e) => setCurrency(e.target.value)}
              className="rounded-lg border border-stone-300 bg-white px-2 py-1 text-xs"
            >
              <option value="ETB">ETB</option>
              <option value="USD">USD</option>
              <option value="EUR">EUR</option>
              <option value="GBP">GBP</option>
            </select>

            {token ? (
              <>
                <Link to="/cart" className="rounded-lg px-2.5 py-1.5 hover:bg-stone-100">
                  {t('nav.cart')} ({cartCount})
                </Link>
                <Link to="/notifications" className="rounded-lg px-2.5 py-1.5 hover:bg-stone-100">
                  Alerts ({unreadNotifs})
                </Link>
                <Link to="/account/orders" className="rounded-lg px-2.5 py-1.5 font-medium text-emerald-800 hover:bg-emerald-50">
                  {t('nav.account')}
                </Link>
                {user?.sellerProfile?.verificationStatus === 'approved' ? (
                  <Link to="/seller" className="rounded-lg bg-amber-100 px-2.5 py-1.5 font-medium text-amber-900">
                    {t('nav.seller')}
                  </Link>
                ) : (
                  <Link to="/seller/apply" className="rounded-lg px-2.5 py-1.5 text-stone-700 hover:bg-stone-100">
                    Sell
                  </Link>
                )}
                {user?.isAdmin && (
                  <Link to="/admin" className="rounded-lg bg-stone-900 px-2.5 py-1.5 text-white">
                    {t('nav.admin')}
                  </Link>
                )}
                <button
                  type="button"
                  onClick={() => dispatch(clearCredentials())}
                  className="rounded-lg px-2.5 py-1.5 text-stone-600 hover:bg-stone-100"
                >
                  {t('auth.logout')}
                </button>
              </>
            ) : (
              <>
                <Link to="/login" className="rounded-lg px-3 py-1.5 font-medium text-stone-700 hover:bg-stone-100">
                  {t('auth.login')}
                </Link>
                <Link to="/register" className="rounded-lg bg-emerald-800 px-3 py-1.5 font-medium text-white hover:bg-emerald-900">
                  {t('auth.register')}
                </Link>
              </>
            )}
          </div>
        </div>
      </header>

      <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-6">
        <Outlet />
      </main>

      <footer className="border-t border-stone-200 bg-white">
        <div className="mx-auto flex max-w-7xl flex-col justify-between gap-4 px-4 py-6 text-xs text-stone-600 sm:flex-row">
          <p>© {new Date().getFullYear()} SabawyanShop — Ethiopian Cultural Marketplace</p>
          <div className="flex flex-wrap gap-4">
            <Link to="/how-it-works" className="hover:text-emerald-800">How It Works</Link>
            <Link to="/help/rental-policy" className="hover:text-emerald-800">Rental Policy</Link>
            <Link to="/help/custom-order-policy" className="hover:text-emerald-800">Custom Policy</Link>
            <Link to="/help/terms" className="hover:text-emerald-800">Terms</Link>
            <Link to="/support" className="hover:text-emerald-800">Support</Link>
          </div>
        </div>
      </footer>
    </div>
  );
}
