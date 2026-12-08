import client from '../../../shared/api/client';

export const chatApi = {
  getConversations: () => client.get('/conversations').then((r) => r.data),
  createOrGetConversation: (data) => client.post('/conversations', data).then((r) => r.data),
  getMessages: (conversationId, params) =>
    client.get(`/conversations/${conversationId}/messages`, { params }).then((r) => r.data),
  sendMessage: (conversationId, data) =>
    client.post(`/conversations/${conversationId}/messages`, data).then((r) => r.data),
  muteConversation: (conversationId, muted = true) =>
    client.put(`/conversations/${conversationId}/mute`, { muted }).then((r) => r.data),
  blockConversation: (conversationId) =>
    client.put(`/conversations/${conversationId}/block`).then((r) => r.data),
  reportConversation: (conversationId, reason) =>
    client.post(`/conversations/${conversationId}/report`, { reason }).then((r) => r.data),
  getQuickReplies: () => client.get('/conversations/quick-replies').then((r) => r.data),
  saveQuickReplies: (quickReplies) =>
    client.put('/conversations/quick-replies', { quickReplies }).then((r) => r.data),
};
