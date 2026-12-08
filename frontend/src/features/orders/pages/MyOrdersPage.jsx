import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ordersApi } from '../api';
import { Badge, Card, CardListSkeleton, EmptyState, PageHeader, PriceTag, Select } from '../../../shared/components';
import { formatDate } from '../../../shared/utils/formatters';

export default function MyOrdersPage() {
  const [orders, setOrders] = useState([]);
  const [status, setStatus] = useState('');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    setLoading(true);
    ordersApi
      .getOrders({ role: 'buyer', ...(status && { status }) })
      .then((res) => setOrders(res.data || []))
      .catch(() => setOrders([]))
      .finally(() => setLoading(false));
  }, [status]);

  return (
    <div>
      <PageHeader
        title="My orders"
        subtitle="Track purchase orders, payment confirmations, and deliveries."
        actions={
          <Select
            aria-label="Filter by status"
            value={status}
            onChange={(e) => setStatus(e.target.value)}
            options={[
              { value: '', label: 'All statuses' },
              { value: 'pending', label: 'Pending' },
              { value: 'paid', label: 'Paid' },
              { value: 'shipped', label: 'Shipped' },
              { value: 'delivered', label: 'Delivered' },
              { value: 'completed', label: 'Completed' },
              { value: 'cancelled', label: 'Cancelled' },
            ]}
          />
        }
      />

      {loading ? (
        <CardListSkeleton rows={4} />
      ) : orders.length === 0 ? (
        <EmptyState title="No orders found" />
      ) : (
        <div className="space-y-3">
          {orders.map((o) => (
            <Card key={o._id} className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-heading font-semibold text-[#1F2F5C]">#{o.orderNumber}</span>
                  <Badge status={o.status} />
                  <Badge status={o.paymentStatus} />
                </div>
                <p className="mt-1 text-xs text-[#4A4F5B]">
                  {formatDate(o.createdAt)} | Seller: {o.seller?.sellerProfile?.shopName || o.seller?.fullName || '[SELLER]'}
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <PriceTag amount={o.total} />
                {o.paymentStatus === 'pending' && (
                  <Link
                    to={`/account/orders/${o._id}/payment`}
                    className="inline-flex min-h-[44px] items-center rounded-[8px] bg-[#E3E9F4] px-3 text-xs font-semibold text-[#1F2F5C]"
                  >
                    I have paid
                  </Link>
                )}
                <Link
                  to={`/account/orders/${o._id}`}
                  className="inline-flex min-h-[44px] items-center rounded-[8px] border border-[#DDD6C5] px-3 text-xs font-semibold text-[#1C2230]"
                >
                  View detail
                </Link>
              </div>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}

