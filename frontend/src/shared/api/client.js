import axios from 'axios';
import { store } from '../../store';
import { clearCredentials, setCredentials } from '../../features/auth/slice';

const baseURL = import.meta.env.VITE_API_URL || '/api/v1';

const client = axios.create({
  baseURL,
  headers: { 'Content-Type': 'application/json' },
});

client.interceptors.request.use((config) => {
  const token = store.getState().auth.token || localStorage.getItem('token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

client.interceptors.response.use(
  (res) => res,
  async (err) => {
    const original = err.config;
    const status = err.response?.status;

    if (status === 401 && !original?._retry && !original?.url?.includes('/auth/')) {
      original._retry = true;
      const refreshToken = localStorage.getItem('refreshToken');
      if (refreshToken) {
        try {
          const refreshRes = await axios.post(`${baseURL}/auth/refresh-token`, {
            refreshToken,
          });
          const { accessToken, refreshToken: nextRefresh } = refreshRes.data?.data || {};
          if (accessToken) {
            const currentUser = store.getState().auth.user;
            store.dispatch(
              setCredentials({
                user: currentUser,
                token: accessToken,
                refreshToken: nextRefresh || refreshToken,
              }),
            );
            original.headers.Authorization = `Bearer ${accessToken}`;
            return client(original);
          }
        } catch {
          store.dispatch(clearCredentials());
        }
      }
    }

    const message =
      err.response?.data?.error ||
      err.response?.data?.message ||
      err.message ||
      'Request failed';
    return Promise.reject({ status, message, details: err.response?.data?.details });
  },
);

export default client;
