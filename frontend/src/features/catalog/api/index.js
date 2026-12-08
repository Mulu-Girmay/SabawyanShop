import client from '../../../shared/api/client';

export const catalogApi = {
  getListings: (params) => client.get('/listings', { params }).then((r) => r.data),
  getListing: (id) => client.get(`/listings/${id}`).then((r) => r.data),
  getListingAvailability: (id, params) =>
    client.get(`/listings/${id}/availability`, { params }).then((r) => r.data),
  getCategories: (params) => client.get('/categories', { params }).then((r) => r.data),
  getCultures: () => client.get('/cultures').then((r) => r.data),
  getRegions: () => client.get('/regions').then((r) => r.data),
  getOccasions: () => client.get('/occasions').then((r) => r.data),
  getCollections: () => client.get('/collections').then((r) => r.data),
  getCollectionBySlug: (slug) => client.get(`/collections/${slug}`).then((r) => r.data),
  getContent: (params) => client.get('/content', { params }).then((r) => r.data),
  getContentBySlug: (slug) => client.get(`/content/${slug}`).then((r) => r.data),
  getSellerShop: (id) => client.get(`/sellers/${id}`).then((r) => r.data),
  getSellerListings: (sellerId, params) =>
    client.get(`/listings/seller/${sellerId}`, { params }).then((r) => r.data),
};
