import { useEffect, useRef, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { useSelector } from 'react-redux';
import toast from 'react-hot-toast';
import { chatApi } from '../api';
import { socketClient } from '../../../shared/realtime/socketClient';
import { isAdminUser, isApprovedSellerUser } from '../../../shared/utils/authRedirect';
import {
  formatConversationTitle,
  formatParticipantSummary,
  getUserDisplayName,
  getUserRoleLabel,
} from '../utils/participants';
import {
  Button,
  Card,
  ChatBubble,
  ChatSkeleton,
  EmptyState,
  PageHeader,
  Select,
} from '../../../shared/components';

function isConvMuted(conv, userId) {
  return Boolean(
    (conv?.mutedBy || []).some((m) => String(m?._id || m) === String(userId)),
  );
}

function getConvUnread(conv, userId) {
  if (!conv?.unreadCounts || !userId) return 0;
  return Number(conv.unreadCounts[userId] || 0);
}

export default function MessagesPage() {
  const { conversationId } = useParams();
  const user = useSelector((s) => s.auth.user);
  const userId = user?._id || user?.id;
  const isSeller = isApprovedSellerUser(user);
  const messagesBase = isAdminUser(user)
    ? '/admin/messages'
    : isSeller
      ? '/seller/messages'
      : '/messages';

  const [conversations, setConversations] = useState([]);
  const [messages, setMessages] = useState([]);
  const [quickReplies, setQuickReplies] = useState([]);
  const [text, setText] = useState('');
  const [msgType, setMsgType] = useState('text');
  const [attachmentUrl, setAttachmentUrl] = useState('');
  const [search, setSearch] = useState('');
  const [searchOpen, setSearchOpen] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [loading, setLoading] = useState(true);
  const menuRef = useRef(null);

  useEffect(() => {
    chatApi
      .getConversations()
      .then((res) => setConversations(res.data || []))
      .finally(() => setLoading(false));

    if (isSeller) {
      chatApi.getQuickReplies().then((res) => setQuickReplies(res.data || [])).catch(() => {});
    }
  }, [isSeller]);

  useEffect(() => {
    setMenuOpen(false);
    setSearchOpen(false);
    setSearch('');
  }, [conversationId]);

  useEffect(() => {
    if (!conversationId) return undefined;
    chatApi
      .getMessages(conversationId, search ? { search } : {})
      .then((res) => {
        setMessages(res.data || []);
        if (userId) {
          setConversations((prev) =>
            prev.map((c) =>
              c._id === conversationId
                ? { ...c, unreadCounts: { ...(c.unreadCounts || {}), [userId]: 0 } }
                : c,
            ),
          );
          window.dispatchEvent(new CustomEvent('sabawyan-chat-read'));
        }
      });

    socketClient.emit('join-conversation', conversationId);
    const handler = (msg) => {
      if (msg.conversation === conversationId) {
        setMessages((prev) => (prev.some((m) => m._id === msg._id) ? prev : [...prev, msg]));
      } else if (userId && String(msg?.sender?._id || msg?.sender || '') !== String(userId)) {
        setConversations((prev) =>
          prev.map((c) =>
            c._id === msg.conversation
              ? {
                  ...c,
                  unreadCounts: {
                    ...(c.unreadCounts || {}),
                    [userId]: getConvUnread(c, userId) + 1,
                  },
                }
              : c,
          ),
        );
      }
    };
    socketClient.on('new-message', handler);
    return () => {
      socketClient.off('new-message', handler);
      socketClient.emit('leave-conversation', conversationId);
    };
  }, [conversationId, search, userId]);

  useEffect(() => {
    if (!menuOpen) return undefined;
    const onPointerDown = (e) => {
      if (menuRef.current && !menuRef.current.contains(e.target)) {
        setMenuOpen(false);
      }
    };
    const onKeyDown = (e) => {
      if (e.key === 'Escape') setMenuOpen(false);
    };
    document.addEventListener('mousedown', onPointerDown);
    document.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('mousedown', onPointerDown);
      document.removeEventListener('keydown', onKeyDown);
    };
  }, [menuOpen]);

  const activeConv = conversations.find((c) => c._id === conversationId);
  const isMuted = isConvMuted(activeConv, userId);

  const handleSend = async (e) => {
    e.preventDefault();
    if ((!text.trim() && !attachmentUrl.trim()) || !conversationId) return;
    try {
      const payload = {
        content: text,
        type: msgType,
        ...(attachmentUrl.trim() && {
          attachments: [{ url: attachmentUrl.trim(), name: 'Attachment' }],
        }),
      };
      const res = await chatApi.sendMessage(conversationId, payload);
      setMessages((prev) =>
        prev.some((m) => m._id === res.data?._id) ? prev : [...prev, res.data],
      );
      setText('');
      setAttachmentUrl('');
      setMsgType('text');
    } catch (err) {
      toast.error(err.message || 'Send failed');
    }
  };

  const handleMute = async () => {
    setMenuOpen(false);
    const nextMuted = !isMuted;
    try {
      await chatApi.muteConversation(conversationId, nextMuted);
      setConversations((prev) =>
        prev.map((c) => {
          if (c._id !== conversationId) return c;
          const prevMuted = (c.mutedBy || []).filter(
            (m) => String(m?._id || m) !== String(userId),
          );
          return {
            ...c,
            mutedBy: nextMuted ? [...prevMuted, userId] : prevMuted,
          };
        }),
      );
      window.dispatchEvent(new CustomEvent('sabawyan-chat-updated'));
      toast.success(nextMuted ? 'Conversation muted' : 'Conversation unmuted');
    } catch (err) {
      toast.error(err.message || 'Could not update mute setting');
    }
  };

  const handleBlock = async () => {
    setMenuOpen(false);
    try {
      await chatApi.blockConversation(conversationId);
      toast.success('User blocked');
    } catch (err) {
      toast.error(err.message || 'Could not block user');
    }
  };

  const handleReport = async () => {
    setMenuOpen(false);
    try {
      await chatApi.reportConversation(conversationId, 'Reported by user');
      toast.success('Conversation reported');
    } catch (err) {
      toast.error(err.message || 'Could not report conversation');
    }
  };

  if (loading) return <ChatSkeleton />;

  const receiverName = formatConversationTitle(activeConv, userId);
  const disputeSubtitle =
    activeConv?.type === 'dispute' ? formatParticipantSummary(activeConv.participants) : '';
  const initials = receiverName
    .split(/\s+/)
    .slice(0, 2)
    .map((w) => w[0]?.toUpperCase() || '')
    .join('');

  return (
    <div>
      <PageHeader
        title="Messages"
        subtitle="Real-time threads for listings, orders, rentals, custom requests, and support."
      />

      <div className="grid grid-cols-1 gap-4 md:grid-cols-[270px_1fr]">
        {/* Conversation inbox (hidden on mobile when a chat is active) */}
        <Card className={`space-y-1 p-3 ${conversationId ? 'hidden md:block' : 'block'}`}>
          {conversations.length === 0 ? (
            <p className="p-3 text-xs text-[#4A4F5B]">No conversations yet.</p>
          ) : (
            conversations.map((c) => {
              const otherName = formatConversationTitle(c, userId);
              const muted = isConvMuted(c, userId);
              const unread = muted ? 0 : getConvUnread(c, userId);

              return (
                <Link
                  key={c._id}
                  to={`${messagesBase}/${c._id}`}
                  className={`flex min-h-[44px] items-center justify-between gap-2 rounded-[8px] p-3 text-sm transition ${
                    conversationId === c._id
                      ? 'bg-[#E3E9F4] font-semibold text-[#1F2F5C]'
                      : 'hover:bg-[#F6F1E7]'
                  }`}
                >
                  <div className="min-w-0">
                    <p className="truncate">{otherName}</p>
                    <p className="text-xs capitalize text-[#4A4F5B]">
                      {String(c.type || '').replace(/_/g, ' ')}
                    </p>
                  </div>
                  {muted ? (
                    <span className="shrink-0 rounded-full bg-[#EDE5D4] px-2 py-0.5 text-[10px] font-medium text-[#4A4F5B]">
                      Muted
                    </span>
                  ) : (
                    unread > 0 && (
                      <span
                        aria-label={`${unread} unread message(s)`}
                        className="inline-flex min-w-[20px] shrink-0 items-center justify-center rounded-full bg-[#B3433F] px-1.5 py-0.5 text-[11px] font-bold leading-none text-white"
                      >
                        {unread}
                      </span>
                    )
                  )}
                </Link>
              );
            })
          )}
        </Card>

        {/* Active thread (hidden on mobile when no conversationId selected) */}
        <Card
          className={`flex min-h-[480px] flex-col p-3 sm:p-5 ${
            !conversationId ? 'hidden md:flex' : 'flex'
          }`}
        >
          {!conversationId ? (
            <EmptyState
              title="Select a conversation"
              description="Choose a thread from the left to read and reply."
            />
          ) : (
            <>
              {/* Clean chat header: receiver name, search toggle icon, 3 vertical dots menu */}
              <div className="mb-3 space-y-2 border-b border-[#EDE5D4] pb-3">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex min-w-0 items-center gap-2.5">
                    <Link
                      to={messagesBase}
                      aria-label="Back to conversations"
                      className="inline-flex min-h-[44px] min-w-[44px] shrink-0 items-center justify-center rounded-[8px] border border-[#DDD6C5] bg-white text-[#1F2F5C] hover:bg-[#EDE5D4] md:hidden"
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
                        <path d="M19 12H5" />
                        <path d="m12 19-7-7 7-7" />
                      </svg>
                    </Link>

                    <div
                      aria-hidden="true"
                      className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[#E3E9F4] text-xs font-bold text-[#1F2F5C]"
                    >
                      {initials || 'S'}
                    </div>

                    <div className="min-w-0">
                      <h2 className="truncate font-heading text-base font-semibold text-[#1C2230]">
                        {receiverName}
                      </h2>
                      <p className="truncate text-xs text-[#4A4F5B]">
                        {disputeSubtitle || (
                          <span className="capitalize">
                            {String(activeConv?.type || 'Direct message').replace(/_/g, ' ')}
                          </span>
                        )}
                        {isMuted ? ' · Muted' : ''}
                      </p>
                    </div>
                  </div>

                  <div className="flex shrink-0 items-center gap-1">
                    <button
                      type="button"
                      aria-label="Search messages"
                      aria-expanded={searchOpen}
                      onClick={() => {
                        setSearchOpen((v) => !v);
                        if (searchOpen) setSearch('');
                      }}
                      className={`inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-[8px] border transition ${
                        searchOpen
                          ? 'border-[#1F2F5C] bg-[#E3E9F4] text-[#1F2F5C]'
                          : 'border-[#DDD6C5] bg-white text-[#1C2230] hover:bg-[#EDE5D4]'
                      }`}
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
                        <circle cx="11" cy="11" r="7" />
                        <path d="m20 20-3.5-3.5" />
                      </svg>
                    </button>

                    <div ref={menuRef} className="relative">
                      <button
                        type="button"
                        aria-label="Conversation actions"
                        aria-haspopup="menu"
                        aria-expanded={menuOpen}
                        onClick={() => setMenuOpen((v) => !v)}
                        className={`inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-[8px] border transition ${
                          menuOpen
                            ? 'border-[#1F2F5C] bg-[#E3E9F4] text-[#1F2F5C]'
                            : 'border-[#DDD6C5] bg-white text-[#1C2230] hover:bg-[#EDE5D4]'
                        }`}
                      >
                        <svg
                          aria-hidden="true"
                          viewBox="0 0 24 24"
                          fill="currentColor"
                          className="h-4 w-4"
                        >
                          <circle cx="12" cy="5" r="1.75" />
                          <circle cx="12" cy="12" r="1.75" />
                          <circle cx="12" cy="19" r="1.75" />
                        </svg>
                      </button>

                      {menuOpen && (
                        <div
                          role="menu"
                          className="absolute right-0 z-20 mt-1.5 w-48 rounded-[12px] border border-[#DDD6C5] bg-white p-1.5 shadow-lg"
                        >
                          <button
                            type="button"
                            role="menuitem"
                            onClick={handleMute}
                            className="flex min-h-[44px] w-full items-center rounded-[8px] px-3 text-left text-sm font-medium text-[#1C2230] hover:bg-[#EDE5D4]"
                          >
                            {isMuted ? 'Unmute conversation' : 'Mute conversation'}
                          </button>
                          <button
                            type="button"
                            role="menuitem"
                            onClick={handleBlock}
                            className="flex min-h-[44px] w-full items-center rounded-[8px] px-3 text-left text-sm font-medium text-[#1C2230] hover:bg-[#EDE5D4]"
                          >
                            Block user
                          </button>
                          <button
                            type="button"
                            role="menuitem"
                            onClick={handleReport}
                            className="flex min-h-[44px] w-full items-center rounded-[8px] px-3 text-left text-sm font-medium text-[#B3433F] hover:bg-[#FDF4F3]"
                          >
                            Report conversation
                          </button>
                        </div>
                      )}
                    </div>
                  </div>
                </div>

                {searchOpen && (
                  <div className="flex items-center gap-2">
                    <input
                      type="text"
                      aria-label="Search messages"
                      autoFocus
                      value={search}
                      onChange={(e) => setSearch(e.target.value)}
                      placeholder="Search in conversation..."
                      className="min-h-[44px] flex-1 rounded-[8px] border border-[#DDD6C5] bg-white px-3 text-sm text-[#1C2230]"
                    />
                    {search && (
                      <Button variant="outline" onClick={() => setSearch('')}>
                        Clear
                      </Button>
                    )}
                  </div>
                )}
              </div>

              <div className="flex-1 space-y-3 overflow-y-auto py-2">
                {messages.length === 0 ? (
                  <p className="py-8 text-center text-xs text-[#4A4F5B]">
                    {search ? 'No messages match your search.' : 'No messages yet. Say hello below.'}
                  </p>
                ) : (
                  messages.map((m) => (
                    <ChatBubble
                      key={m._id}
                      message={m}
                      isMine={(m.sender?._id || m.sender) === userId}
                      senderLabel={
                        activeConv?.type === 'dispute'
                          ? `${getUserDisplayName(m.sender)} (${getUserRoleLabel(m.sender)})`
                          : ''
                      }
                    />
                  ))
                )}
              </div>

              {isSeller && quickReplies.length > 0 && (
                <div className="mt-2 flex flex-wrap gap-1.5 border-t border-[#EDE5D4] pt-2">
                  {quickReplies.map((qr, idx) => (
                    <button
                      key={idx}
                      type="button"
                      onClick={() => setText(qr.text)}
                      className="min-h-[36px] rounded-[8px] border border-[#DDD6C5] bg-[#F6F1E7] px-2.5 text-xs font-medium text-[#1F2F5C]"
                    >
                      {qr.title}
                    </button>
                  ))}
                </div>
              )}

              <form onSubmit={handleSend} className="mt-3 space-y-2 border-t border-[#EDE5D4] pt-3">
                <div className="flex flex-wrap gap-2">
                  <div className="w-36">
                    <Select
                      aria-label="Message type"
                      value={msgType}
                      onChange={(e) => setMsgType(e.target.value)}
                      options={[
                        { value: 'text', label: 'Text' },
                        { value: 'image', label: 'Image' },
                        { value: 'file', label: 'PDF / File' },
                        { value: 'voice', label: 'Voice note' },
                      ]}
                    />
                  </div>
                  {msgType !== 'text' && (
                    <input
                      type="url"
                      aria-label="Attachment URL"
                      value={attachmentUrl}
                      onChange={(e) => setAttachmentUrl(e.target.value)}
                      placeholder="Attachment URL (https://...)"
                      className="min-h-[44px] flex-1 rounded-[8px] border border-[#DDD6C5] px-3 text-sm"
                    />
                  )}
                </div>
                <div className="flex gap-2">
                  <label htmlFor="chat-msg" className="sr-only">Write a message</label>
                  <input
                    id="chat-msg"
                    type="text"
                    value={text}
                    onChange={(e) => setText(e.target.value)}
                    placeholder="Write a message..."
                    className="min-h-[44px] min-w-0 flex-1 rounded-[8px] border border-[#DDD6C5] px-3 text-sm"
                  />
                  <Button type="submit">Send</Button>
                </div>
              </form>
            </>
          )}
        </Card>
      </div>
    </div>
  );
}
