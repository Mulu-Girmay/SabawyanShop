import { useState } from 'react';
import { Link, NavLink } from 'react-router-dom';
import ThemeToggle from './ThemeToggle';
import HamburgerIcon from './HamburgerIcon';

export default function Sidebar({
  title,
  subtitle,
  homeTo = '/',
  storeTo = '/shop',
  storeLabel = 'Store',
  navItems = [],
  secondaryTitle = '',
  secondaryNavItems = [],
  footerLinks = [],
  ariaLabel = 'Sidebar navigation',
}) {
  const [open, setOpen] = useState(false);

  return (
    <>
      {/* Mobile top bar */}
      <header className="flex items-center justify-between bg-[#1F2F5C] px-4 py-3 text-white md:hidden">
        <button
          type="button"
          aria-expanded={open}
          aria-label="Toggle sidebar menu"
          onClick={() => setOpen((v) => !v)}
          className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-[8px] bg-[#3B5B92] text-white"
        >
          <HamburgerIcon open={open} />
        </button>
        <Link to={homeTo} className="font-heading text-lg font-semibold text-white">
          {title}
        </Link>
        <div className="flex items-center gap-2">
          <ThemeToggle variant="indigo" />
          <Link to={storeTo} className="inline-flex min-h-[44px] items-center text-xs text-[#E3E9F4]">
            {storeLabel}
          </Link>
        </div>
      </header>

      {open && (
        <button
          type="button"
          aria-label="Close sidebar menu"
          onClick={() => setOpen(false)}
          className="fixed inset-0 z-40 bg-black/25 md:hidden"
        />
      )}

      {/* Indigo left sidebar */}
      <aside
        className={`${
          open
            ? 'fixed left-3 top-[68px] z-50 block max-h-[78vh] w-60 max-w-[78vw] overflow-y-auto rounded-[12px] shadow-xl'
            : 'hidden'
        } shrink-0 bg-[#1F2F5C] p-4 text-white md:static md:flex md:max-h-none md:w-60 md:flex-col md:justify-between md:rounded-none md:shadow-none`}
      >
        <div>
          <Link
            to={homeTo}
            className="hidden min-h-[44px] items-center px-2 font-heading text-xl font-semibold text-white md:flex"
          >
            {title}
          </Link>
          {subtitle && (
            <p className="mb-4 px-2 text-xs text-[#E3E9F4]">{subtitle}</p>
          )}
          <nav aria-label={ariaLabel} className="space-y-1">
            {navItems.map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.end}
                onClick={() => setOpen(false)}
                className={({ isActive }) =>
                  `flex min-h-[44px] items-center rounded-[8px] px-3 text-sm font-medium transition ${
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

          {secondaryNavItems.length > 0 && (
            <div className="mt-5 border-t border-[#3B5B92]/80 pt-4">
              {secondaryTitle && (
                <p className="mb-2 px-3 text-[11px] font-semibold uppercase tracking-wider text-[#E3E9F4]/80">
                  {secondaryTitle}
                </p>
              )}
              <nav aria-label={secondaryTitle || 'Account navigation'} className="space-y-1">
                {secondaryNavItems.map((item) => (
                  <NavLink
                    key={item.to}
                    to={item.to}
                    onClick={() => setOpen(false)}
                    className={({ isActive }) =>
                      `flex min-h-[44px] items-center rounded-[8px] px-3 text-sm font-medium transition ${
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
          )}
        </div>

        <div className="mt-6 border-t border-[#3B5B92] pt-4 text-xs space-y-2">
          <div className="hidden items-center justify-between px-3 md:flex">
            <span className="text-[#E3E9F4]">Appearance</span>
            <ThemeToggle variant="indigo" />
          </div>
          {footerLinks.map((link) => (
            <Link
              key={link.to}
              to={link.to}
              onClick={() => setOpen(false)}
              className="flex min-h-[44px] items-center rounded-[8px] px-3 text-[#E3E9F4] hover:bg-[#3B5B92]/50"
            >
              {link.label}
            </Link>
          ))}
        </div>
      </aside>
    </>
  );
}
