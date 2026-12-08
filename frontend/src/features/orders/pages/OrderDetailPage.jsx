import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import toast from 'react-hot-toast';
import { ordersApi } from '../api';
import { reviewsApi } from '../../reviews/api';
import { disputesApi } from '../../disputes/api';
import {
  Badge,
  Button,
  Card,
  CaseDetailSkeleton,
  EmptyState,
  PageHeader,
  PriceTag,
  Select,
  Stepper,
} from '../../../shared/components';

const ORDER_STEPS = ['Pending', 'Paid', 'Confirmed', 'Shipped', 'Delivered', 'Completed'];
const STEP_MAP = {
  pending: 0, paid: 1, confirmed: 2, processing: 2, shipped: 3, delivered: 4, completed: 5,
};

export default function OrderDetailPage() {
  const { id } = useParams();
  const [order, setOrder] = useState(null);
  const [reviewText, setReviewText] = useState('');
  const [rating, setRating] = useState('5');
  const [disputeReason, setDisputeReason] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const load = () => {
    setLoading(true);
    ordersApi
      .getOrder(id)
      .then((res) => setOrder(res.data))
      .catch((err) => setError(err.message || 'Order not found'))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    load();
  }, [id]);

  const handleConfirmDelivery = async () => {
    try {
      await ordersApi.confirmDelivery(id);
      toast.success('Delivery confirmed');
      load();
    } catch (err) {
      toast.error(err.message || 'Could not confirm delivery');
    }
  };

  const handleReview = async (e) => {
    e.preventDefault();
    try {
      await reviewsApi.createReview({
        targetType: 'listing',
        targetId: order.items[0].product._id || order.items[0].product,
        refType: 'order',
        refId: order._id,
        ratings: { overall: Number(rating) },
        text: reviewText,
      });
      toast.success('Verified review submitted');
      setReviewText('');
    } catch (err) {
      toast.error(err.message || 'Review failed');
    }
  };

  const handleDispute = async (e) => {
    e.preventDefault();
    try {
      await disputesApi.openDispute({
        refType: 'order',
        refId: order._id,
        reason: disputeReason,
      });
      toast.success('Dispute opened');
      setDisputeReason('');
    } catch (err) {
      toast.error(err.message || 'Could not open dispute');
    }
  };

  if (loading) return <CaseDetailSkeleton />;
  if (error || !order) return <EmptyState title="Order unavailable" description={error} />;

  return (
    <div className="space-y-6">
      <PageHeader
        title={`Order #${order.orderNumber}`}
        subtitle={`Tracking: ${order.trackingNumber || 'Pending'}`}
        actions={
          <div className="flex flex-wrap gap-2">
            <Badge status={order.status} />
            <Link
              to={`/account/orders/${order._id}/payment`}
              className="inline-flex min-h-[44px] items-center rounded-[8px] bg-[#E3E9F4] px-3.5 text-xs font-semibold text-[#1F2F5C]"
            >
              Payment instructions
            </Link>
            {['shipped', 'delivered'].includes(order.status) && (
              <Button variant="success" onClick={handleConfirmDelivery}>
                Confirm delivery
              </Button>
            )}
          </div>
        }
      />

      <Stepper steps={ORDER_STEPS} currentIndex={STEP_MAP[order.status] ?? 0} />

      <Card className="space-y-3">
        <h2 className="font-heading text-base font-semibold">Items</h2>
        {order.items?.map((item, i) => (
          <div key={i} className="flex justify-between border-t border-[#EDE5D4] pt-2 text-sm">
            <span>{item.name} × {item.quantity}</span>
            <PriceTag amount={item.total} />
          </div>
        ))}
        <div className="flex justify-between border-t border-[#DDD6C5] pt-3 font-semibold">
          <span>Total</span>
          <PriceTag amount={order.total} />
        </div>
      </Card>

      {['delivered', 'completed'].includes(order.status) && order.items?.[0] && (
        <Card>
          <form onSubmit={handleReview} className="space-y-3">
            <h2 className="font-heading text-base font-semibold">Leave verified review</h2>
            <Select
              label="Rating"
              value={rating}
              onChange={(e) => setRating(e.target.value)}
              options={[5, 4, 3, 2, 1].map((n) => ({ value: String(n), label: `${n} / 5` }))}
            />
            <div>
              <label htmlFor="ord-rev" className="mb-1.5 block text-xs font-semibold">Comment</label>
              <textarea
                id="ord-rev"
                rows={3}
                value={reviewText}
                onChange={(e) => setReviewText(e.target.value)}
                className="w-full rounded-[8px] border border-[#DDD6C5] bg-white p-3 text-sm"
              />
            </div>
            <Button type="submit">Submit review</Button>
          </form>
        </Card>
      )}

      <Card>
        <form onSubmit={handleDispute} className="space-y-3">
          <h2 className="font-heading text-base font-semibold">Open dispute</h2>
          <label htmlFor="ord-disp" className="block text-xs text-[#4A4F5B]">
            Describe the issue with this order
          </label>
          <textarea
            id="ord-disp"
            rows={2}
            required
            value={disputeReason}
            onChange={(e) => setDisputeReason(e.target.value)}
            className="w-full rounded-[8px] border border-[#DDD6C5] bg-white p-3 text-sm"
          />
          <Button type="submit" variant="danger">Open dispute</Button>
        </form>
      </Card>
    </div>
  );
}

