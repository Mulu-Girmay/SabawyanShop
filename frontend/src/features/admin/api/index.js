import client from '../../../shared/api/client';

export const adminApi = {
  getStats: () => client.get('/admin/stats').then((r) => r.data),
  getUsers: (params) => client.get('/admin/users', { params }).then((r) => r.data),
  getUser: (id) => client.get(`/admin/users/${id}`).then((r) => r.data),
  updateUser: (id, data) => client.put(`/admin/users/${id}`, data).then((r) => r.data),
  suspendUser: (id, data) => client.put(`/admin/users/${id}/suspend`, data).then((r) => r.data),
  getSellerApplications: (params) => client.get('/admin/sellers', { params }).then((r) => r.data),
  reviewSeller: (id, data) => client.put(`/admin/sellers/${id}/review`, data).then((r) => r.data),
  getListings: (params) => client.get('/admin/listings', { params }).then((r) => r.data),
  moderateListing: (id, data) =>
    client.put(`/admin/listings/${id}/moderate`, data).then((r) => r.data),
  deleteListing: (id) => client.delete(`/admin/products/${id}`).then((r) => r.data),
  createCategory: (data) => client.post('/categories', data).then((r) => r.data),
  updateCategory: (id, data) => client.put(`/categories/${id}`, data).then((r) => r.data),
  createTaxonomy: (type, data) => client.post(`/${type}`, data).then((r) => r.data),
  getTransactions: (params) => client.get('/admin/transactions', { params }).then((r) => r.data),
  forceStatus: (refType, refId, data) =>
    client.put(`/admin/transactions/${refType}/${refId}/status`, data).then((r) => r.data),
  getFeeLedger: (params) => client.get('/fees', { params }).then((r) => r.data),
  settleFee: (id, data) => client.put(`/fees/${id}/settle`, data).then((r) => r.data),
  settleSellerFees: (sellerId, data) =>
    client.post(`/fees/seller/${sellerId}/settle-all`, data).then((r) => r.data),
  suspendOverdueSeller: (sellerId, data) =>
    client.post(`/fees/seller/${sellerId}/suspend-overdue`, data).then((r) => r.data),
  exportReconciliation: (params) =>
    client.get('/admin/finance/reconciliation', { params }).then((r) => r.data),
  getSettings: () => client.get('/admin/settings').then((r) => r.data),
  updateSetting: (key, value) =>
    client.put(`/admin/settings/${key}`, { value }).then((r) => r.data),
  upsertCollection: (data, id) =>
    (id ? client.put(`/admin/collections/${id}`, data) : client.post('/admin/collections', data)).then((r) => r.data),
  upsertContent: (data, id) =>
    (id ? client.put(`/admin/content/${id}`, data) : client.post('/admin/content', data)).then((r) => r.data),
  removeReview: (id, note) =>
    client.put(`/admin/reviews/${id}/remove`, { note }).then((r) => r.data),
  getAuditLogs: (params) => client.get('/admin/audit-logs', { params }).then((r) => r.data),
  getReports: (params) => client.get('/admin/reports', { params }).then((r) => r.data),
};
