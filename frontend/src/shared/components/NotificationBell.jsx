import { useEffect, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { useSelector } from 'react-redux';
import { notificationsApi } from '../../features/notifications/api';
import { socketClient } from '../realtime/socketClient';

/**
 * Shared notification bell button with live unread badge synced via API and Socket.IO.
 */
export default function NotificationBell({ to = '/notifications', className = '' }) {
  const { token } = useSelector((s) => s.auth);
  const location = useLocation();
  const [unreadCount, setUnreadCount] = useState(0);

  useEffect(() => {
    if (!token) {
      setUnreadCount(0);
      return;
    }
    notificationsApi
      .getUnreadCount()
      .then((res) => setUnreadCount(res.unreadCount ?? res.data?.unreadCount ?? 0))
      .catch(() => {});
  }, [token, location.pathname]);

  useEffect(() => {
    if (!token) return undefined;
    const onNotif = (payload) => {
      if (typeof payload?.unreadCount === 'number') {
        setUnreadCount(payload.unreadCount);
      } else {
        setUnreadCount((c) => c + 1);
      }
    };
    socketClient.on('new-notification', onNotif);
    return () => socketClient.off('new-notification', onNotif);
  }, [token]);

  return (
    <Link
      to={to}
      aria-label={unreadCount > 0 ? `Notifications (${unreadCount} unread)` : 'Notifications'}
      title="Notifications"
      className={`relative inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-[8px] border border-[#DDD6C5] bg-white px-2.5 text-[#1F2F5C] transition hover:bg-[#EDE5D4] ${className}`.trim()}
    >
      <svg
        aria-hidden="true"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
        className="h-4 w-4"
      >
        <path d="M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9" />
        <path d="M10.3 21a1.94 1.94 0 0 0 3.4 0" />
      </svg>
      {unreadCount > 0 && (
        <span className="absolute -right-1 -top-1 inline-flex min-w-[18px] items-center justify-center rounded-full bg-[#B3433F] px-1 text-[10px] font-bold leading-4 text-white">
          {unreadCount > 99 ? '99+' : unreadCount}
        </span>
      )}
    </Link>
  );
}
