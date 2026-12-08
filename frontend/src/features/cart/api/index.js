import client from '../../../shared/api/client';

export const cartApi = {
  getCart: () => client.get('/cart').then((r) => r.data),
  addToCart: (data) => client.post('/cart', data).then((r) => r.data),
  updateCartItem: (productId, data) =>
    client.put(`/cart/${productId}`, data).then((r) => r.data),
  removeFromCart: (productId, variantId) =>
    client.delete(`/cart/${productId}`, { params: { variantId } }).then((r) => r.data),
  clearCart: () => client.delete('/cart/clear').then((r) => r.data),
};
