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
  Select,
} from '../../../shared/components';

export default function MessagesPage() {
  const { conversationId } = useParams();
  const user = useSelector((s) => s.auth.user);
  const userId = user?._id || user?.id;
  const isSeller = Boolean(user?.isSeller || user?.roles?.includes('seller'));

  const [conversations, setConversations] = useState([]);
  const [messages, setMessages] = useState([]);
  const [quickReplies, setQuickReplies] = useState([]);
  const [text, setText] = useState('');
  const [msgType, setMsgType] = useState('text');
  const [attachmentUrl, setAttachmentUrl] = useState('');
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);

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
      setMessages((prev) => [...prev, res.data]);
      setText('');
      setAttachmentUrl('');
      setMsgType('text');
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
        <Card className="space-y-1 p-3">
          {conversations.length === 0 ? (
            <p className="p-3 text-xs text-[#4A4F5B]">No conversations yet.</p>
          ) : (
            conversations.map((c) => {
              const other = c.participants?.find((p) => p._id !== userId) || c.participants?.[0];
              return (
                <Link
                  key={c._id}
                  to={`/messages/${c._id}`}
                  className={`block min-h-[44px] rounded-[8px] p-3 text-sm ${
                    conversationId === c._id
                      ? 'bg-[#E3E9F4] font-semibold text-[#1F2F5C]'
                      : 'hover:bg-[#F6F1E7]'
                  }`}
                >
                  <p>{other?.sellerProfile?.shopName || other?.fullName || 'Conversation'}</p>
                  <p className="text-xs text-[#4A4F5B] capitalize">{c.type.replace(/_/g, ' ')}</p>
                </Link>
              );
            })
          )}
        </Card>

        <Card className="flex min-h-[480px] flex-col">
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
                <div className="flex flex-wrap gap-2">
                  <Button
                    variant="outline"
                    onClick={() => chatApi.muteConversation(conversationId, true).then(() => toast.success('Muted'))}
                  >
                    Mute
                  </Button>
                  <Button
                    variant="outline"
                    onClick={() => chatApi.blockConversation(conversationId).then(() => toast.success('Blocked'))}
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
                    className="min-h-[44px] flex-1 rounded-[8px] border border-[#DDD6C5] px-3 text-sm"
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
