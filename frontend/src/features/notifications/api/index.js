import client from '../../../shared/api/client';

export const notificationsApi = {
  getNotifications: (params) => client.get('/notifications', { params }).then((r) => r.data),
  getUnreadCount: () => client.get('/notifications/unread').then((r) => r.data),
  markAsRead: (id) => client.put(`/notifications/${id}/read`).then((r) => r.data),
  markAllAsRead: () => client.put('/notifications/read-all').then((r) => r.data),
  deleteNotification: (id) => client.delete(`/notifications/${id}`).then((r) => r.data),
};
