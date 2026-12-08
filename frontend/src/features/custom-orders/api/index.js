import client from '../../../shared/api/client';

export const customOrdersApi = {
  createRequest: (data) => client.post('/custom-requests', data).then((r) => r.data),
  getRequests: (params) => client.get('/custom-requests', { params }).then((r) => r.data),
  getRequestDetail: (id) => client.get(`/custom-requests/${id}`).then((r) => r.data),
  reviewRequest: (id, data) => client.put(`/custom-requests/${id}/review`, data).then((r) => r.data),
  uploadRevision: (id, data) => client.post(`/custom-requests/${id}/revisions`, data).then((r) => r.data),
  respondRevision: (id, revId, data) =>
    client.put(`/custom-requests/${id}/revisions/${revId}/respond`, data).then((r) => r.data),
  sendQuote: (id, data) => client.post(`/custom-requests/${id}/quotes`, data).then((r) => r.data),
  respondQuote: (id, quoteId, data) =>
    client.put(`/custom-requests/${id}/quotes/${quoteId}/respond`, data).then((r) => r.data),
  postProduction: (id, data) => client.post(`/custom-requests/${id}/production`, data).then((r) => r.data),
  markDelivered: (id, data) => client.put(`/custom-requests/${id}/deliver`, data).then((r) => r.data),
  confirmComplete: (id) => client.put(`/custom-requests/${id}/complete`).then((r) => r.data),
  flagDeadlineRisk: (id, data) => client.put(`/custom-requests/${id}/deadline-risk`, data).then((r) => r.data),
  consentReuse: (id, data) => client.put(`/custom-requests/${id}/reusable-consent`, data).then((r) => r.data),
  publishListing: (id, data) => client.post(`/custom-requests/${id}/publish-listing`, data).then((r) => r.data),
  cancelRequest: (id, data) => client.put(`/custom-requests/${id}/cancel`, data).then((r) => r.data),
};
