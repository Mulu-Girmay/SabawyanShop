import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { useSelector } from 'react-redux';
import toast from 'react-hot-toast';
import { chatApi } from '../api';
import { socketClient } from '../../../shared/realtime/socketClient';
import {
  Button,
  Card,
  ChatBubble,
  ChatSkeleton,
  EmptyState,
  PageHeader,
} from '../../../shared/components';

export default function MessagesPage() {
  const { conversationId } = useParams();
  const userId = useSelector((s) => s.auth.user?._id || s.auth.user?.id);
  const [conversations, setConversations] = useState([]);
  const [messages, setMessages] = useState([]);
  const [text, setText] = useState('');
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    chatApi
      .getConversations()
      .then((res) => setConversations(res.data || []))
      .finally(() => setLoading(false));
  }, []);

  useEffect(() => {
    if (!conversationId) return;
    chatApi
      .getMessages(conversationId, search ? { search } : {})
      .then((res) => setMessages(res.data || []));
    socketClient.emit('join-conversation', conversationId);
    const handler = (msg) => {
      if (msg.conversation === conversationId) {
        setMessages((prev) => [...prev, msg]);
      }
    };
    socketClient.on('new-message', handler);
    return () => {
      socketClient.off('new-message', handler);
      socketClient.emit('leave-conversation', conversationId);
    };
  }, [conversationId, search]);

  const handleSend = async (e) => {
    e.preventDefault();
    if (!text.trim() || !conversationId) return;
    try {
      const res = await chatApi.sendMessage(conversationId, { content: text });
      setMessages((prev) => [...prev, res.data]);
      setText('');
    } catch (err) {
      toast.error(err.message || 'Send failed');
    }
  };

  if (loading) return <ChatSkeleton />;

  return (
    <div>
      <PageHeader
        title="Messages"
        subtitle="Real-time threads for listings, orders, rentals, custom requests, and support."
      />

      <div className="grid grid-cols-1 gap-4 md:grid-cols-[260px_1fr]">
        <Card className="p-3 space-y-1">
          {conversations.length === 0 ? (
            <p className="p-3 text-xs text-[#4A4F5B]">No conversations yet.</p>
          ) : (
            conversations.map((c) => {
              const other = c.participants?.find((p) => p._id !== userId) || c.participants?.[0];
              return (
                <Link
                  key={c._id}
                  to={`/messages/${c._id}`}
                  className={`block min-h-[44px] rounded-[8px] p-3 text-sm ${conversationId === c._id
                    ? 'bg-[#E3E9F4] font-semibold text-[#1F2F5C]'
                    : 'hover:bg-[#F6F1E7]'
                    }`}
                >
                  <p>{other?.sellerProfile?.shopName || other?.fullName || 'Conversation'}</p>
                  <p className="text-xs text-[#4A4F5B] capitalize">{c.type}</p>
                </Link>
              );
            })
          )}
        </Card>

        <Card className="flex min-h-[460px] flex-col">
          {!conversationId ? (
            <EmptyState
              title="Select a conversation"
              description="Choose a thread from the left to read and reply."
            />
          ) : (
            <>
              <div className="mb-3 flex flex-wrap items-center justify-between gap-2 border-b border-[#EDE5D4] pb-3">
                <input
                  type="text"
                  aria-label="Search messages"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Search messages..."
                  className="min-h-[44px] rounded-[8px] border border-[#DDD6C5] px-3 text-sm"
                />
                <div className="flex gap-2">
                  <Button
                    variant="outline"
                    onClick={() => chatApi.blockConversation(conversationId).then(() => toast.success('Conversation blocked'))}
                  >
                    Block
                  </Button>
                  <Button
                    variant="danger"
                    onClick={() => chatApi.reportConversation(conversationId, 'Reported by user').then(() => toast.success('Reported'))}
                  >
                    Report
                  </Button>
                </div>
              </div>

              <div className="flex-1 space-y-3 overflow-y-auto py-2">
                {messages.map((m) => (
                  <ChatBubble
                    key={m._id}
                    message={m}
                    isMine={(m.sender?._id || m.sender) === userId}
                  />
                ))}
              </div>

              <form onSubmit={handleSend} className="mt-3 flex gap-2 border-t border-[#EDE5D4] pt-3">
                <label htmlFor="chat-msg" className="sr-only">Write a message</label>
                <input
                  id="chat-msg"
                  type="text"
                  value={text}
                  onChange={(e) => setText(e.target.value)}
                  placeholder="Write a message..."
                  className="min-h-[44px] flex-1 rounded-[8px] border border-[#DDD6C5] px-3 text-sm"
                />
                <Button type="submit">Send</Button>
              </form>
            </>
          )}
        </Card>
      </div>
    </div>
  );
}

