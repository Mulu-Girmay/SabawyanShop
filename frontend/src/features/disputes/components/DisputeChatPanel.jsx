import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { useSelector } from 'react-redux';
import toast from 'react-hot-toast';
import { chatApi } from '../../chat/api';
import { getUserDisplayName, getUserRoleLabel } from '../../chat/utils/participants';
import { socketClient } from '../../../shared/realtime/socketClient';
import { isAdminUser, isApprovedSellerUser } from '../../../shared/utils/authRedirect';
import { Button, Card, ChatBubble } from '../../../shared/components';

/**
 * Shared real-time 3-party dispute mediation chat panel (Buyer, Seller, Admin).
 */
export default function DisputeChatPanel({ conversation, dispute }) {
  const user = useSelector((s) => s.auth.user);
  const userId = user?._id || user?.id;
  const convId = conversation?._id;
  const isClosed = dispute?.status === 'closed';

  const messagesPath = isAdminUser(user)
    ? `/admin/messages/${convId}`
    : isApprovedSellerUser(user)
      ? `/seller/messages/${convId}`
      : `/messages/${convId}`;

  const [messages, setMessages] = useState([]);
  const [loading, setLoading] = useState(Boolean(convId));
  const [text, setText] = useState('');
  const [sending, setSending] = useState(false);
  const bottomRef = useRef(null);

  useEffect(() => {
    if (!convId) {
      setLoading(false);
      return undefined;
    }
    setLoading(true);
    chatApi
      .getMessages(convId)
      .then((res) => {
        setMessages(res.data || []);
        window.dispatchEvent(new CustomEvent('sabawyan-chat-read'));
      })
      .catch(() => {})
      .finally(() => setLoading(false));

    socketClient.emit('join-conversation', convId);
    const onNewMessage = (msg) => {
      const msgConvId = String(msg?.conversation?._id || msg?.conversation || '');
      if (msgConvId !== String(convId)) return;
      setMessages((prev) => (prev.some((m) => m._id === msg._id) ? prev : [...prev, msg]));
    };
    socketClient.on('new-message', onNewMessage);

    return () => {
      socketClient.off('new-message', onNewMessage);
      socketClient.emit('leave-conversation', convId);
    };
  }, [convId]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
  }, [messages.length]);

  const handleSend = async (e) => {
    e.preventDefault();
    if (!text.trim() || !convId || isClosed) return;
    setSending(true);
    try {
      const res = await chatApi.sendMessage(convId, {
        content: text.trim(),
        type: 'text',
      });
      const created = res.data;
      setMessages((prev) =>
        prev.some((m) => m._id === created?._id) ? prev : [...prev, created],
      );
      setText('');
    } catch (err) {
      toast.error(err.message || 'Could not send message');
    } finally {
      setSending(false);
    }
  };

  const participants = conversation?.participants || [];

  return (
    <Card className="space-y-4">
      <div className="flex flex-wrap items-start justify-between gap-2 border-b border-[#EDE5D4] pb-3">
        <div>
          <h2 className="font-heading text-lg font-semibold text-[#1F2F5C]">
            Dispute Mediation Chat
          </h2>
          <p className="text-xs text-[#4A4F5B]">
            Shared room for Buyer, Seller, and Admin to discuss resolution.
          </p>
        </div>
        {convId && (
          <Link
            to={messagesPath}
            className="inline-flex min-h-[36px] items-center rounded-[8px] border border-[#DDD6C5] bg-white px-3 text-xs font-semibold text-[#1F2F5C] hover:bg-[#EDE5D4]"
          >
            Open in Messages
          </Link>
        )}
      </div>

      {participants.length > 0 && (
        <div className="flex flex-wrap gap-1.5">
          {participants.map((p) => {
            const role = getUserRoleLabel(p);
            const name = getUserDisplayName(p);
            return (
              <span
                key={p._id || name}
                className="inline-flex items-center gap-1 rounded-full bg-[#F6F1E7] px-2.5 py-1 text-[11px] font-medium text-[#1C2230]"
              >
                <span>{name}</span>
                {role && (
                  <span className="rounded bg-[#E3E9F4] px-1.5 py-0.5 text-[10px] font-semibold text-[#1F2F5C]">
                    {role}
                  </span>
                )}
              </span>
            );
          })}
        </div>
      )}

      {!convId ? (
        <p className="text-sm text-[#4A4F5B]">Dispute chat room is initializing.</p>
      ) : (
        <>
          <div className="max-h-[340px] min-h-[180px] space-y-3 overflow-y-auto rounded-[10px] border border-[#EDE5D4] bg-[#FBF9F5] p-3">
            {loading ? (
              <p className="py-6 text-center text-xs text-[#4A4F5B]">Loading messages...</p>
            ) : messages.length === 0 ? (
              <p className="py-6 text-center text-xs text-[#4A4F5B]">
                No messages yet. Admin, Buyer, or Seller can start the discussion below.
              </p>
            ) : (
              messages.map((m) => {
                const senderId = String(m.sender?._id || m.sender || '');
                const isMine = senderId === String(userId);
                const role = getUserRoleLabel(m.sender);
                const senderLabel = role
                  ? `${getUserDisplayName(m.sender)} (${role})`
                  : getUserDisplayName(m.sender);
                return (
                  <ChatBubble
                    key={m._id}
                    message={m}
                    isMine={isMine}
                    senderLabel={senderLabel}
                  />
                );
              })
            )}
            <div ref={bottomRef} />
          </div>

          {isClosed ? (
            <p className="text-xs text-[#4A4F5B]">
              This dispute is closed; new mediation messages are disabled.
            </p>
          ) : (
            <form onSubmit={handleSend} className="flex flex-wrap gap-2">
              <input
                type="text"
                aria-label="Dispute chat message"
                value={text}
                onChange={(e) => setText(e.target.value)}
                placeholder="Write a message to the other party and Admin..."
                className="min-h-[44px] flex-1 rounded-[8px] border border-[#DDD6C5] bg-white px-3 text-sm text-[#1C2230]"
              />
              <Button type="submit" disabled={sending || !text.trim()}>
                {sending ? 'Sending...' : 'Send'}
              </Button>
            </form>
          )}
        </>
      )}
    </Card>
  );
}
