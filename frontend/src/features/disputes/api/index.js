import client from '../../../shared/api/client';

export const disputesApi = {
  openDispute: (data) => client.post('/disputes', data).then((r) => r.data),
  getDisputes: (params) => client.get('/disputes', { params }).then((r) => r.data),
  getDisputeDetail: (id) => client.get(`/disputes/${id}`).then((r) => r.data),
  addEvidence: (id, data) => client.post(`/disputes/${id}/evidence`, data).then((r) => r.data),
  resolveDispute: (id, data) => client.put(`/disputes/${id}/resolve`, data).then((r) => r.data),
};
