import { createSlice } from '@reduxjs/toolkit';

const slice = createSlice({
  name: 'notifications',
  initialState: { items: [], unreadCount: 0 },
  reducers: {
    setNotifications(state, { payload }) {
      state.items = payload;
      state.unreadCount = payload.filter((n) => !n.read).length;
    },
    markAllRead(state) {
      state.items.forEach((n) => { n.read = true; });
      state.unreadCount = 0;
    },
  },
});

export const { setNotifications, markAllRead } = slice.actions;
export default slice.reducer;
