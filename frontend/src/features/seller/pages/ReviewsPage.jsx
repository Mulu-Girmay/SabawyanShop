import { useEffect, useState } from 'react';
import { useSelector } from 'react-redux';
import toast from 'react-hot-toast';
import { reviewsApi } from '../../reviews/api';
import { catalogApi } from '../../catalog/api';
import {
  Badge,
  Button,
  Card,
  EmptyState,
  Input,
  Modal,
  PageHeader,
  Select,
  CardListSkeleton,
} from '../../../shared/components';
import { formatDate } from '../../../shared/utils/formatters';

export default function ReviewsPage() {
  const user = useSelector((s) => s.auth.user);
  const sellerId = user?._id || user?.id;
  const [scope, setScope] = useState('seller');
  const [listings, setListings] = useState([]);
  const [reviews, setReviews] = useState([]);
  const [loading, setLoading] = useState(true);
  const [replying, setReplying] = useState(null);
  const [replyText, setReplyText] = useState('');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!sellerId) return;
    catalogApi
      .getSellerListings(sellerId)
      .then((res) => setListings(res.data || []))
      .catch(() => setListings([]));
  }, [sellerId]);

  const load = () => {
    if (!sellerId) {
      setLoading(false);
      return;
    }
    setLoading(true);
    const targetType = scope === 'seller' ? 'seller' : 'listing';
    const targetId = scope === 'seller' ? sellerId : scope;
    reviewsApi
      .getReviewsForTarget(targetType, targetId)
      .then((res) => setReviews(res.data || []))
      .catch(() => setReviews([]))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    load();
  }, [scope, sellerId]);

  const handleReply = async (e) => {
    e.preventDefault();
    if (!replyText.trim()) return toast.error('Reply text is required');
    setSaving(true);
    try {
      await reviewsApi.replyToReview(replying._id, replyText.trim());
      toast.success('Reply posted');
      setReplying(null);
      setReplyText('');
      load();
    } catch (err) {
      toast.error(err.message || 'Could not post reply');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-5">
      <PageHeader
        title="Shop reviews"
        subtitle="Read verified buyer and renter ratings, respond publicly, and credit collaborating artisans."
        actions={
          <Select
            aria-label="Filter review target"
            value={scope}
            onChange={(e) => setScope(e.target.value)}
            options={[
              { value: 'seller', label: 'Seller profile reviews' },
              ...listings.map((l) => ({
                value: l._id,
                label: `Listing: ${l.name}`,
              })),
            ]}
          />
        }
      />

      <div className="grid gap-4 sm:grid-cols-3">
        <Card>
          <p className="text-xs text-[#4A4F5B]">Average rating</p>
          <p className="mt-1 font-heading text-2xl font-bold text-[#1F2F5C]">
            {user?.sellerProfile?.ratingAvg ? `${user.sellerProfile.ratingAvg} / 5` : '[RATING]'}
          </p>
        </Card>
        <Card>
          <p className="text-xs text-[#4A4F5B]">Verified reviews</p>
          <p className="mt-1 font-heading text-2xl font-bold text-[#1F2F5C]">
            {user?.sellerProfile?.ratingCount ?? reviews.length}
          </p>
        </Card>
        <Card>
          <p className="text-xs text-[#4A4F5B]">Awaiting reply</p>
          <p className="mt-1 font-heading text-2xl font-bold text-[#8A5A12]">
            {reviews.filter((r) => !r.sellerReply?.text).length}
          </p>
        </Card>
      </div>

      {loading ? (
        <CardListSkeleton rows={4} />
      ) : reviews.length === 0 ? (
        <EmptyState
          title="No reviews yet"
          body="Verified buyers and renters can review your shop or listings once a transaction completes."
        />
      ) : (
        <div className="space-y-3">
          {reviews.map((rev) => (
            <Card key={rev._id} className="space-y-3">
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-heading font-semibold text-[#1F2F5C]">
                      {rev.author?.fullName || rev.author?.username || '[BUYER]'}
                    </span>
                    <Badge tone="buy">{rev.ratings?.overall || 5} / 5</Badge>
                    {rev.verified && <Badge tone="success">Verified {rev.refType?.replace('_', ' ')}</Badge>}
                  </div>
                  <p className="mt-0.5 text-xs text-[#4A4F5B]">{formatDate(rev.createdAt)}</p>
                </div>
                {!rev.sellerReply?.text && (
                  <Button
                    variant="secondary"
                    size="sm"
                    onClick={() => {
                      setReplying(rev);
                      setReplyText('');
                    }}
                  >
                    Reply
                  </Button>
                )}
              </div>

              {rev.text && <p className="text-sm text-[#1C2230]">{rev.text}</p>}

              {(rev.designerMention || rev.tailorMention) && (
                <p className="text-xs text-[#4A4F5B]">
                  Artisan credits:{' '}
                  {rev.designerMention && <span>Designer: {rev.designerMention}</span>}
                  {rev.designerMention && rev.tailorMention && ' | '}
                  {rev.tailorMention && <span>Tailor: {rev.tailorMention}</span>}
                </p>
              )}

              {rev.sellerReply?.text && (
                <div className="rounded-[8px] border border-[#DDD6C5] bg-[#F6F1E7] p-3 text-sm">
                  <p className="text-xs font-semibold text-[#1F2F5C]">
                    Your reply {rev.sellerReply.repliedAt ? `(${formatDate(rev.sellerReply.repliedAt)})` : ''}
                  </p>
                  <p className="mt-1 text-[#1C2230]">{rev.sellerReply.text}</p>
                </div>
              )}
            </Card>
          ))}
        </div>
      )}

      <Modal
        open={Boolean(replying)}
        onClose={() => setReplying(null)}
        title="Reply to verified review"
        footer={
          <>
            <Button variant="secondary" onClick={() => setReplying(null)}>
              Cancel
            </Button>
            <Button type="submit" form="reply-review-form" disabled={saving}>
              {saving ? 'Posting...' : 'Post reply'}
            </Button>
          </>
        }
      >
        <form id="reply-review-form" onSubmit={handleReply} className="space-y-3">
          {replying?.text && (
            <p className="rounded-[8px] bg-[#EDE5D4] p-3 text-xs text-[#4A4F5B]">
              "{replying.text}"
            </p>
          )}
          <Input
            label="Public seller reply"
            as="textarea"
            rows={4}
            placeholder="Thank the customer or share context..."
            value={replyText}
            onChange={(e) => setReplyText(e.target.value)}
            required
          />
        </form>
      </Modal>
    </div>
  );
}
