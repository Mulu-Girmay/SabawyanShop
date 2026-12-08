import { useCallback, useEffect, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { useSelector } from 'react-redux';
import { chatApi } from '../../features/chat/api';
import { socketClient } from '../realtime/socketClient';

function isConversationMuted(conv, userId) {
  return Boolean(
    (conv?.mutedBy || []).some((m) => String(m?._id || m) === String(userId)),
  );
}

function getConversationUnread(conv, userId) {
  if (!conv?.unreadCounts || !userId) return 0;
  return Number(conv.unreadCounts[userId] || 0);
}

export default function FloatingChatButton({ to = '/messages', label = 'Messages' }) {
  const { token, user } = useSelector((s) => s.auth);
  const userId = user?._id || user?.id;
  const location = useLocation();

  const [unreadTotal, setUnreadTotal] = useState(0);

  const refreshUnread = useCallback(() => {
    if (!token || !userId) {
      setUnreadTotal(0);
      return;
    }
    chatApi
      .getConversations()
      .then((res) => {
        const list = res.data || [];
        const count = list.reduce((sum, conv) => {
          if (isConversationMuted(conv, userId)) return sum;
          return sum + getConversationUnread(conv, userId);
        }, 0);
        setUnreadTotal(count);
      })
      .catch(() => {});
  }, [token, userId]);

  useEffect(() => {
    refreshUnread();
  }, [refreshUnread, location.pathname]);

  useEffect(() => {
    if (!token || !userId) return undefined;

    const handleNewMessage = (msg) => {
      const senderId = String(msg?.sender?._id || msg?.sender || '');
      if (senderId === String(userId)) return;
      if (msg?.conversation && location.pathname.includes(msg.conversation)) {
        return;
      }
      // Refresh against server so muted conversations are ignored accurately
      refreshUnread();
    };

    const handleReadSync = () => refreshUnread();

    socketClient.on('new-message', handleNewMessage);
    window.addEventListener('sabawyan-chat-read', handleReadSync);
    window.addEventListener('sabawyan-chat-updated', handleReadSync);
    return () => {
      socketClient.off('new-message', handleNewMessage);
      window.removeEventListener('sabawyan-chat-read', handleReadSync);
      window.removeEventListener('sabawyan-chat-updated', handleReadSync);
    };
  }, [token, userId, location.pathname, refreshUnread]);

  if (!token) return null;
  if (location.pathname === to || location.pathname.startsWith(`${to}/`)) return null;

  return (
    <Link
      to={to}
      aria-label={unreadTotal > 0 ? `${label} (${unreadTotal} unread)` : label}
      title={label}
      className="fixed bottom-20 right-4 z-40 inline-flex min-h-[52px] items-center gap-2 rounded-full border border-[#3B5B92] bg-[#1F2F5C] px-4 text-sm font-semibold text-white shadow-lg transition hover:-translate-y-0.5 hover:bg-[#3B5B92] md:bottom-6 md:right-6"
    >
      <span className="relative inline-flex items-center justify-center">
        <svg
          aria-hidden="true"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
          className="h-5 w-5"
        >
          <path d="M21 12a8 8 0 0 1-11.6 7.1L4 20l1-4.8A8 8 0 1 1 21 12Z" />
        </svg>
        {unreadTotal > 0 && (
          <span
            aria-hidden="true"
            className="absolute -right-1.5 -top-1.5 h-2.5 w-2.5 rounded-full bg-[#F3D188] ring-2 ring-[#1F2F5C]"
          />
        )}
      </span>
      <span className="hidden sm:inline">{label}</span>
      {unreadTotal > 0 && (
        <span className="inline-flex min-w-[20px] items-center justify-center rounded-full bg-[#B3433F] px-1.5 py-0.5 text-[11px] font-bold leading-none text-white">
          {unreadTotal > 99 ? '99+' : unreadTotal}
        </span>
      )}
    </Link>
  );
}
