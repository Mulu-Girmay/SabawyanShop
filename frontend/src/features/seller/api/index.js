import client from '../../../shared/api/client';

export const sellerApi = {
  apply: (data) => client.post('/sellers/apply', data).then((r) => r.data),
  getDashboard: () => client.get('/sellers/dashboard').then((r) => r.data),
  getMyProfile: () => client.get('/sellers/me/profile').then((r) => r.data),
  updateMyProfile: (data) => client.put('/sellers/me/profile', data).then((r) => r.data),
  createListing: (data) => client.post('/listings', data).then((r) => r.data),
  updateListing: (id, data) => client.put(`/listings/${id}`, data).then((r) => r.data),
  deleteListing: (id) => client.delete(`/listings/${id}`).then((r) => r.data),
  blockDates: (id, data) => client.post(`/listings/${id}/availability/block`, data).then((r) => r.data),
  unblockDates: (id, blockId) =>
    client.delete(`/listings/${id}/availability/block/${blockId}`).then((r) => r.data),
  getFees: (params) => client.get('/fees', { params }).then((r) => r.data),
  getContacts: (params) => client.get('/seller-contacts', { params }).then((r) => r.data),
  createContact: (data) => client.post('/seller-contacts', data).then((r) => r.data),
  updateContact: (id, data) => client.put(`/seller-contacts/${id}`, data).then((r) => r.data),
  deleteContact: (id) => client.delete(`/seller-contacts/${id}`).then((r) => r.data),
};
