import { Link, NavLink } from 'react-router-dom';
import { useDispatch, useSelector } from 'react-redux';
import { useI18n } from '../hooks/useI18n';
import { clearCredentials } from '../../features/auth/slice';
import {
  getDefaultDashboardPath,
  isAdminUser,
  isStaffRestrictedFromBuying,
} from '../utils/authRedirect';

export default function PublicHeader() {
  const dispatch = useDispatch();
  const { user, token } = useSelector((s) => s.auth);
  const cartCount = useSelector((s) => s.cart.items?.length || 0);
  const { language, setLanguage, currency, setCurrency, t } = useI18n();
  const restrictedToStorefront = isStaffRestrictedFromBuying(user);
  const dashboardPath = getDefaultDashboardPath(user, '/account/orders');

  return (
    <header className="sticky top-0 z-30 bg-white">
      <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-3 px-4 py-3">
        <div className="flex items-center gap-6">
          <Link
            to="/"
            className="inline-flex min-h-[44px] items-center gap-2 font-heading text-xl font-bold text-[#1F2F5C]"
          >
            <span>SabawyanShop</span>
          </Link>
          <nav aria-label="Main navigation" className="hidden items-center gap-2 text-sm font-medium text-[#1C2230] md:flex">
            <NavLink
              to="/shop"
              className="inline-flex min-h-[44px] items-center rounded-[8px] px-3 hover:bg-[#E3E9F4] hover:text-[#1F2F5C]"
            >
              {t('nav.shop')}
            </NavLink>
            <NavLink
              to="/how-it-works"
              className="inline-flex min-h-[44px] items-center rounded-[8px] px-3 hover:bg-[#E3E9F4] hover:text-[#1F2F5C]"
            >
              {t('nav.howItWorks')}
            </NavLink>
            <NavLink
              to="/support"
              className="inline-flex min-h-[44px] items-center rounded-[8px] px-3 hover:bg-[#E3E9F4] hover:text-[#1F2F5C]"
            >
              {t('nav.support')}
            </NavLink>
          </nav>
        </div>

        <div className="flex flex-wrap items-center gap-2 text-sm">
          <label className="sr-only" htmlFor="header-lang">Language</label>
          <select
            id="header-lang"
            value={language}
            onChange={(e) => setLanguage(e.target.value)}
            className="min-h-[44px] rounded-[8px] border border-[#DDD6C5] bg-white px-2.5 text-xs font-medium text-[#1C2230]"
          >
            <option value="en">EN</option>
            <option value="am">አማርኛ</option>
            <option value="om">Afaan Oromoo</option>
            <option value="ti">ትግርኛ</option>
          </select>

          <label className="sr-only" htmlFor="header-currency">Currency</label>
          <select
            id="header-currency"
            value={currency}
            onChange={(e) => setCurrency(e.target.value)}
            className="min-h-[44px] rounded-[8px] border border-[#DDD6C5] bg-white px-2.5 text-xs font-medium text-[#1C2230]"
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
                  className="inline-flex min-h-[44px] items-center rounded-[8px] border border-[#DDD6C5] px-3 font-medium text-[#1C2230] hover:bg-[#EDE5D4]"
                >
                  {t('nav.cart')} ({cartCount})
                </Link>
              )}
              <Link
                to={dashboardPath}
                className="inline-flex min-h-[44px] items-center rounded-[8px] bg-[#E3E9F4] px-3 font-semibold text-[#1F2F5C]"
              >
                {restrictedToStorefront
                  ? isAdminUser(user)
                    ? 'Admin Dashboard'
                    : 'Dashboard'
                  : t('nav.account')}
              </Link>
              <button
                type="button"
                onClick={() => dispatch(clearCredentials())}
                className="min-h-[44px] rounded-[8px] px-3 font-medium text-[#4A4F5B] hover:bg-[#EDE5D4]"
              >
                {t('auth.logout')}
              </button>
            </>
          ) : (
            <>
              <Link
                to="/login"
                className="inline-flex min-h-[44px] items-center rounded-[8px] border border-[#DDD6C5] px-3.5 font-medium text-[#1C2230] hover:bg-[#EDE5D4]"
              >
                {t('auth.login')}
              </Link>
              <Link
                to="/register"
                className="inline-flex min-h-[44px] items-center rounded-[8px] bg-[#1F2F5C] px-4 font-semibold text-white hover:bg-[#3B5B92]"
              >
                {t('auth.register')}
              </Link>
            </>
          )}
        </div>
      </div>
    </header>
  );
}
