import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { customOrdersApi } from '../api';
import {
  Badge,
  Card,
  EmptyState,
  PageHeader,
  Select,
  CardListSkeleton,
} from '../../../shared/components';
import { formatDate } from '../../../shared/utils/formatters';

export default function MyCustomRequestsPage() {
  const [items, setItems] = useState([]);
  const [status, setStatus] = useState('');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    setLoading(true);
    customOrdersApi
      .getRequests({ role: 'buyer', ...(status && { status }) })
      .then((res) => setItems(res.data || []))
      .catch(() => setItems([]))
      .finally(() => setLoading(false));
  }, [status]);

  return (
    <div>
      <PageHeader
        title="My custom requests"
        subtitle="Track design approvals, quotes, deposits, and tailor progress."
        actions={
          <div className="flex flex-wrap gap-2">
            <Select
              aria-label="Filter custom requests"
              value={status}
              onChange={(e) => setStatus(e.target.value)}
              options={[
                { value: '', label: 'All stages' },
                { value: 'request_submitted', label: 'Submitted' },
                { value: 'design_in_progress', label: 'Design in progress' },
                { value: 'quote_sent', label: 'Quote sent' },
                { value: 'deposit_paid', label: 'Deposit paid' },
                { value: 'in_production', label: 'In production' },
                { value: 'completed', label: 'Completed' },
              ]}
            />
            <Link
              to="/custom/new"
              className="inline-flex min-h-[44px] items-center rounded-[8px] bg-[#1F2F5C] px-4 text-xs font-semibold text-white"
            >
              New request
            </Link>
          </div>
        }
      />

      {loading ? (
        <CardListSkeleton rows={4} />
      ) : items.length === 0 ? (
        <EmptyState
          title="No custom requests yet"
          action={
            <Link
              to="/custom/new"
              className="inline-flex min-h-[44px] items-center rounded-[8px] bg-[#1F2F5C] px-4 text-sm font-semibold text-white"
            >
              Start a custom brief
            </Link>
          }
        />
      ) : (
        <div className="space-y-3">
          {items.map((cr) => (
            <Card key={cr._id} className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-heading font-semibold text-[#1F2F5C]">
                    #{cr.requestNumber} — {cr.brief?.garmentType}
                  </span>
                  <Badge status={cr.status} />
                </div>
                <p className="mt-1 text-xs text-[#4A4F5B]">
                  Seller: {cr.seller?.sellerProfile?.shopName || cr.seller?.fullName || '[SELLER]'} | {formatDate(cr.createdAt, false)}
                </p>
              </div>
              <Link
                to={`/account/custom/${cr._id}`}
                className="inline-flex min-h-[44px] items-center rounded-[8px] border border-[#DDD6C5] px-3.5 text-xs font-semibold text-[#1C2230]"
              >
                Open thread
              </Link>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
