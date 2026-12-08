import { Link, Outlet } from 'react-router-dom';
import { useI18n } from '../../shared/hooks/useI18n';
import BackButton from '../../shared/components/BackButton';
import ThemeToggle from '../../shared/components/ThemeToggle';

export default function AuthLayout() {
  const { language, setLanguage } = useI18n();

  return (
    <div className="min-h-screen flex flex-col bg-[#F6F1E7] text-[#1C2230]">
      <header className="bg-white">
        <div className="mx-auto flex max-w-5xl items-center justify-between px-4 py-3">
          <Link
            to="/"
            aria-label="Sabawyan home"
            className="inline-flex min-h-[44px] items-center font-heading text-xl font-bold tracking-wide text-[#1F2F5C]"
          >
            SB
          </Link>
          <div className="flex items-center gap-2">
            <ThemeToggle />
            <label htmlFor="auth-lang" className="sr-only">Language</label>
            <select
              id="auth-lang"
              value={language}
              onChange={(e) => setLanguage(e.target.value)}
              className="min-h-[44px] rounded-[8px] border border-[#DDD6C5] bg-white px-2.5 text-xs font-medium text-[#1C2230]"
            >
              <option value="en">EN</option>
              <option value="am">አማርኛ</option>
            </select>
          </div>
        </div>
      </header>

      <main className="flex flex-1 items-center justify-center px-4 py-10">
        <div className="w-full max-w-md rounded-[12px] border border-[#DDD6C5] bg-white p-6">
          <div className="mb-4">
            <BackButton label="Back" />
          </div>
          <Outlet />
        </div>
      </main>
    </div>
  );
}
