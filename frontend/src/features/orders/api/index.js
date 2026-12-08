import client from '../../../shared/api/client';

export const ordersApi = {
  createOrder: (data) => client.post('/orders', data).then((r) => r.data),
  getOrders: (params) => client.get('/orders', { params }).then((r) => r.data),
  getOrder: (id) => client.get(`/orders/${id}`).then((r) => r.data),
  updateOrderStatus: (id, data) => client.put(`/orders/${id}/status`, data).then((r) => r.data),
  confirmDelivery: (id) => client.put(`/orders/${id}/confirm-delivery`).then((r) => r.data),
  requestReturn: (id, data) => client.post(`/orders/${id}/return-request`, data).then((r) => r.data),
  cancelOrder: (id, data) => client.put(`/orders/${id}/cancel`, data).then((r) => r.data),
  getPaymentsForRef: (refType, refId) =>
    client.get(`/payments/ref/${refType}/${refId}`).then((r) => r.data),
  markPaymentPaid: (paymentId, data) =>
    client.put(`/payments/${paymentId}/mark-paid`, data).then((r) => r.data),
  confirmPayment: (paymentId, data) =>
    client.put(`/payments/${paymentId}/confirm`, data).then((r) => r.data),
};
