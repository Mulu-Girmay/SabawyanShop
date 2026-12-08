import client from '../../../shared/api/client';

export const rentalsApi = {
  createBooking: (data) => client.post('/bookings', data).then((r) => r.data),
  getBookings: (params) => client.get('/bookings', { params }).then((r) => r.data),
  getBooking: (id) => client.get(`/bookings/${id}`).then((r) => r.data),
  respondBooking: (id, data) => client.put(`/bookings/${id}/approve`, data).then((r) => r.data),
  recordHandover: (id, data) => client.put(`/bookings/${id}/handover`, data).then((r) => r.data),
  recordReturn: (id, data) => client.put(`/bookings/${id}/return`, data).then((r) => r.data),
  inspectBooking: (id, data) => client.put(`/bookings/${id}/inspect`, data).then((r) => r.data),
  requestExtension: (id, data) => client.post(`/bookings/${id}/extend`, data).then((r) => r.data),
  respondExtension: (id, extId, data) =>
    client.put(`/bookings/${id}/extend/${extId}`, data).then((r) => r.data),
  cancelBooking: (id, data) => client.put(`/bookings/${id}/cancel`, data).then((r) => r.data),
  accrueLateFee: (id) => client.post(`/bookings/${id}/accrue-late-fee`).then((r) => r.data),
  rentToBuy: (id) => client.post(`/bookings/${id}/rent-to-buy`).then((r) => r.data),
};
