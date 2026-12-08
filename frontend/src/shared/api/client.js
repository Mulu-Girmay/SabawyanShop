import axios from 'axios';
import { store } from '../../store';

const client = axios.create({ baseURL: '/api' });

client.interceptors.request.use((config) => {
  const token = store.getState().auth.token;
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

client.interceptors.response.use(
  (res) => res,
  (err) => {
    const status = err.response?.status;
    const message = err.response?.data?.message ?? err.message;
    return Promise.reject({ status, message });
  },
);

export default client;
