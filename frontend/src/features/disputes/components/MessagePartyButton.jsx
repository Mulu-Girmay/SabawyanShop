import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useSelector } from 'react-redux';
import toast from 'react-hot-toast';
import { chatApi } from '../../chat/api';
import { isAdminUser, isApprovedSellerUser } from '../../../shared/utils/authRedirect';

/**
 * Icon button to start or open a direct conversation with a dispute party.
 */
export default function MessagePartyButton({ targetUser, dispute }) {
  const navigate = useNavigate();
  const currentUser = useSelector((s) => s.auth.user);
  const currentUserId = currentUser?._id || currentUser?.id;
  const targetId = targetUser?._id || targetUser;
  const [opening, setOpening] = useState(false);

  if (!targetId || String(targetId) === String(currentUserId)) {
    return null;
  }

  const targetName =
    targetUser?.sellerProfile?.shopName ||
    targetUser?.fullName ||
    targetUser?.username ||
    'user';

  const isAdmin = isAdminUser(currentUser);
  const messagesBase = isAdmin
    ? '/admin/messages'
    : isApprovedSellerUser(currentUser)
      ? '/seller/messages'
      : '/messages';

  const convType = isAdmin
    ? 'support'
    : dispute?.refType === 'booking'
      ? 'booking'
      : dispute?.refType === 'custom_request'
        ? 'custom_request'
        : 'order';

  const handleOpenChat = async () => {
    setOpening(true);
    try {
      const res = await chatApi.createOrGetConversation({
        participantId: targetId,
        type: convType,
        refType: 'Dispute',
        refId: dispute?._id || null,
      });
      const convId = res.data?._id;
      navigate(convId ? `${messagesBase}/${convId}` : messagesBase);
    } catch (err) {
      toast.error(err.message || `Could not open chat with ${targetName}`);
    } finally {
      setOpening(false);
    }
  };

  return (
    <button
      type="button"
      onClick={handleOpenChat}
      disabled={opening}
      aria-label={`Message ${targetName}`}
      title={`Message ${targetName}`}
      className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-[8px] border border-[#DDD6C5] bg-white text-[#1F2F5C] transition hover:bg-[#EDE5D4] disabled:opacity-50"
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
        <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z" />
      </svg>
    </button>
  );
}
