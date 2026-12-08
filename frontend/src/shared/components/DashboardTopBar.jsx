import { useSelector } from 'react-redux';
import ThemeToggle from './ThemeToggle';
import LogoutButton from './LogoutButton';
import NotificationBell from './NotificationBell';

export default function DashboardTopBar({
  title,
  notificationsTo = '/notifications',
}) {
  const { user } = useSelector((s) => s.auth);

  return (
    <div className="mb-4 flex flex-wrap items-center justify-between gap-3 rounded-[12px] border border-[#DDD6C5] bg-white px-4 py-2.5">
      <div className="min-w-0">
        <p className="truncate font-heading text-sm font-semibold text-[#1F2F5C] sm:text-base">
          {title}
        </p>
        <p className="truncate text-xs text-[#4A4F5B]">
          Signed in as {user?.fullName || user?.username || '[USER]'}
        </p>
      </div>

      <div className="flex items-center gap-2">
        <NotificationBell to={notificationsTo} />
        <ThemeToggle />
        <LogoutButton />
      </div>
    </div>
  );
}
