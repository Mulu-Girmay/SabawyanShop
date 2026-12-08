import { createSlice } from '@reduxjs/toolkit';

const slice = createSlice({
  name: 'cart',
  initialState: { items: [] },
  reducers: {
    addItem(state, { payload }) {
      const existing = state.items.find((i) => i.listingId === payload.listingId);
      if (existing) existing.quantity += payload.quantity;
      else state.items.push(payload);
    },
    removeItem(state, { payload }) {
      state.items = state.items.filter((i) => i.id !== payload);
    },
    clearCart(state) {
      state.items = [];
    },
  },
});

export const { addItem, removeItem, clearCart } = slice.actions;
export default slice.reducer;
