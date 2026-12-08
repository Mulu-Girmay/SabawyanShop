import { createSlice } from '@reduxjs/toolkit';

const safeParseUser = () => {
  try {
    return JSON.parse(localStorage.getItem('user') ?? 'null');
  } catch {
    return null;
  }
};

const initialState = {
  user: safeParseUser(),
  token: localStorage.getItem('token'),
  refreshToken: localStorage.getItem('refreshToken'),
  twoFactorPendingToken: null,
  twoFactorVerified: localStorage.getItem('twoFactorVerified') === 'true',
};

const authSlice = createSlice({
  name: 'auth',
  initialState,
  reducers: {
    setCredentials(state, { payload }) {
      state.user = payload.user;
      state.token = payload.token || payload.accessToken;
      if (payload.refreshToken) {
        state.refreshToken = payload.refreshToken;
        localStorage.setItem('refreshToken', payload.refreshToken);
      }
      state.twoFactorPendingToken = null;
      if (payload.twoFactorVerified !== undefined) {
        state.twoFactorVerified = Boolean(payload.twoFactorVerified);
        localStorage.setItem('twoFactorVerified', String(state.twoFactorVerified));
      } else if (payload.user?.isAdmin && !payload.user?.adminSecurity?.twoFactorEnabled) {
        state.twoFactorVerified = true;
        localStorage.setItem('twoFactorVerified', 'true');
      }
      localStorage.setItem('user', JSON.stringify(payload.user));
      localStorage.setItem('token', state.token);
    },
    setUser(state, { payload }) {
      state.user = payload;
      localStorage.setItem('user', JSON.stringify(payload));
    },
    setTwoFactorPending(state, { payload }) {
      state.twoFactorPendingToken = payload;
      state.twoFactorVerified = false;
      localStorage.setItem('twoFactorVerified', 'false');
    },
    clearCredentials(state) {
      state.user = null;
      state.token = null;
      state.refreshToken = null;
      state.twoFactorPendingToken = null;
      state.twoFactorVerified = false;
      localStorage.removeItem('user');
      localStorage.removeItem('token');
      localStorage.removeItem('refreshToken');
      localStorage.removeItem('twoFactorVerified');
    },
  },
});

export const {
  setCredentials,
  setUser,
  setTwoFactorPending,
  clearCredentials,
} = authSlice.actions;
export default authSlice.reducer;
