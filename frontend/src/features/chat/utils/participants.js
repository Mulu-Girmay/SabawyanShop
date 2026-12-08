/**
 * Shared display helpers for single and multi-party conversation participants.
 */
export function getUserRoleLabel(user) {
  if (!user || typeof user === 'string') return '';
  if (user.isAdmin) return 'Admin';
  if (user.isSeller || user.sellerProfile?.shopName) return 'Seller';
  return 'Buyer';
}

export function getUserDisplayName(user) {
  if (!user || typeof user === 'string') return 'User';
  return user.sellerProfile?.shopName || user.fullName || user.username || 'User';
}

export function formatConversationTitle(conv, currentUserId) {
  if (!conv) return 'Conversation';
  if (conv.type === 'dispute') {
    const num = conv.disputeId?.disputeNumber || (conv.refId ? String(conv.refId).slice(-6) : '');
    return num ? `Dispute #${num}` : 'Dispute Mediation';
  }
  const other =
    conv.participants?.find((p) => String(p._id || p) !== String(currentUserId)) ||
    conv.participants?.[0];
  return getUserDisplayName(other);
}

export function formatParticipantSummary(participants = []) {
  if (!Array.isArray(participants) || participants.length === 0) return '';
  const labels = participants.map((p) => `${getUserDisplayName(p)} (${getUserRoleLabel(p)})`);
  return [...new Set(labels)].join(' · ');
}
