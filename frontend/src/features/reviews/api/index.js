import client from '../../../shared/api/client';

export const reviewsApi = {
  getReviewsForTarget: (targetType, targetId) =>
    client.get(`/reviews/${targetType}/${targetId}`).then((r) => r.data),
  createReview: (data) => client.post('/reviews', data).then((r) => r.data),
  replyToReview: (id, text) => client.put(`/reviews/${id}/reply`, { text }).then((r) => r.data),
};
