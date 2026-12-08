import client from '../../../shared/api/client';

export const authApi = {
  login: (email, password) => client.post('/auth/login', { email, password }),
  register: (data) => client.post('/auth/register', data),
  verifyOtp: (email, otp) => client.post('/auth/verify-otp', { email, otp }),
  resetPassword: (email) => client.post('/auth/reset-password', { email }),
};
