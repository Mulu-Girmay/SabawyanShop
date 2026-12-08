import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ordersApi } from '../../orders/api';
import {
  Badge,
  EmptyState,
  PageHeader,
  PriceTag,
  Select,
  Table,
  TableSkeleton,
} from '../../../shared/components';
import { formatDate } from '../../../shared/utils/formatters';

export default function SellerOrdersPage() {
  const [orders, setOrders] = useState([]);
  const [status, setStatus] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    setLoading(true);
    setError('');
    ordersApi
      .getOrders({ role: 'seller', ...(status && { status }) })
      .then((res) => setOrders(res.data || []))
      .catch((err) => setError(err.message || 'Could not load incoming orders'))
      .finally(() => setLoading(false));
  }, [status]);

  return (
    <div className="space-y-4">
      <PageHeader
        title="Incoming orders"
        subtitle="Confirm off-platform payments received, ship items, and complete orders."
        actions={
          <Select
            aria-label="Filter orders by status"
            value={status}
            onChange={(e) => setStatus(e.target.value)}
            options={[
              { value: '', label: 'All statuses' },
              { value: 'pending', label: 'Pending' },
              { value: 'paid', label: 'Paid' },
              { value: 'confirmed', label: 'Confirmed' },
              { value: 'shipped', label: 'Shipped' },
              { value: 'delivered', label: 'Delivered' },
              { value: 'completed', label: 'Completed' },
              { value: 'cancelled', label: 'Cancelled' },
            ]}
          />
        }
      />

      {loading ? (
        <TableSkeleton rows={5} />
      ) : error ? (
        <EmptyState title="Orders unavailable" description={error} />
      ) : orders.length === 0 ? (
        <EmptyState
          title="No orders in this status"
          description="Incoming buyer orders will appear here."
        />
      ) : (
        <Table
          rows={orders}
          columns={[
            {
              key: 'orderNumber',
              label: 'Order',
              render: (o) => (
                <div>
                  <p className="font-semibold text-[#1F2F5C]">#{o.orderNumber}</p>
                  <p className="text-xs text-[#4A4F5B]">{formatDate(o.createdAt, false)}</p>
                </div>
              ),
            },
            {
              key: 'buyer',
              label: 'Buyer',
              render: (o) => o.buyer?.fullName || o.buyer?.username || '[BUYER]',
            },
            {
              key: 'total',
              label: 'Total',
              render: (o) => <PriceTag amount={o.total} />,
            },
            {
              key: 'paymentStatus',
              label: 'Payment',
              render: (o) => <Badge status={o.paymentStatus} />,
            },
            {
              key: 'status',
              label: 'Order Status',
              render: (o) => <Badge status={o.status} />,
            },
            {
              key: 'action',
              label: 'Action',
              render: (o) => (
                <Link
                  to={`/seller/orders/${o._id}`}
                  className="inline-flex min-h-[44px] items-center rounded-[8px] bg-[#1F2F5C] px-3.5 text-xs font-semibold text-white hover:bg-[#3B5B92]"
                >
                  Manage
                </Link>
              ),
            },
          ]}
        />
      )}
    </div>
  );
}
