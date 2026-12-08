import client from '../../../shared/api/client';

export const authApi = {
  register: (data) => client.post('/auth/register', data).then((r) => r.data),
  login: (data) => client.post('/auth/login', data).then((r) => r.data),
  verify2FA: (data) => client.post('/auth/verify-2fa', data).then((r) => r.data),
  sendOtp: (data) => client.post('/auth/otp/send', data).then((r) => r.data),
  verifyOtp: (data) => client.post('/auth/otp/verify', data).then((r) => r.data),
  forgotPassword: (data) => client.post('/auth/forgot-password', data).then((r) => r.data),
  resetPassword: (data) => client.post('/auth/reset-password', data).then((r) => r.data),
  getMe: () => client.get('/auth/me').then((r) => r.data),
  logout: () => client.post('/auth/logout').then((r) => r.data),
};
