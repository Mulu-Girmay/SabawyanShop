import client from '../../../shared/api/client';

export const accountApi = {
  updateProfile: (data) => client.put('/users/profile', data).then((r) => r.data),
  updateAddresses: (addresses) => client.put('/users/addresses', { addresses }).then((r) => r.data),
  addAddress: (data) => client.post('/users/addresses', data).then((r) => r.data),
  getWishlist: () => client.get('/users/wishlist').then((r) => r.data),
  addToWishlist: (productId, notifyWhenAvailable = false) =>
    client.post(`/users/wishlist/${productId}`, { notifyWhenAvailable }).then((r) => r.data),
  removeFromWishlist: (productId) =>
    client.delete(`/users/wishlist/${productId}`).then((r) => r.data),
  getMeasurements: () => client.get('/measurements').then((r) => r.data),
  createMeasurement: (data) => client.post('/measurements', data).then((r) => r.data),
  updateMeasurement: (id, data) => client.put(`/measurements/${id}`, data).then((r) => r.data),
  deleteMeasurement: (id) => client.delete(`/measurements/${id}`).then((r) => r.data),
};
