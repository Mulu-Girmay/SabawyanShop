import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { customOrdersApi } from '../../custom-orders/api';
import {
  Badge,
  EmptyState,
  PageHeader,
  Select,
  Table,
  TableSkeleton,
} from '../../../shared/components';
import { formatDate } from '../../../shared/utils/formatters';

export default function SellerCustomRequestsPage() {
  const [items, setItems] = useState([]);
  const [status, setStatus] = useState('');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    setLoading(true);
    customOrdersApi
      .getRequests({ role: 'seller', ...(status && { status }) })
      .then((res) => setItems(res.data || []))
      .catch(() => setItems([]))
      .finally(() => setLoading(false));
  }, [status]);

  return (
    <div className="space-y-4">
      <PageHeader
        title="Custom requests"
        subtitle="Review buyer briefs, assign private designer/tailor contacts, send quotes, and upload progress."
        actions={
          <Select
            aria-label="Filter custom requests"
            value={status}
            onChange={(e) => setStatus(e.target.value)}
            options={[
              { value: '', label: 'All stages' },
              { value: 'request_submitted', label: 'Submitted' },
              { value: 'under_review', label: 'Under review' },
              { value: 'design_in_progress', label: 'Design in progress' },
              { value: 'quote_sent', label: 'Quote sent' },
              { value: 'deposit_paid', label: 'Deposit paid' },
              { value: 'in_production', label: 'In production' },
              { value: 'completed', label: 'Completed' },
            ]}
          />
        }
      />

      {loading ? (
        <TableSkeleton rows={4} />
      ) : items.length === 0 ? (
        <EmptyState title="No custom design requests yet" />
      ) : (
        <Table
          rows={items}
          columns={[
            {
              key: 'request',
              label: 'Request',
              render: (r) => (
                <div>
                  <p className="font-semibold text-[#1F2F5C]">#{r.requestNumber} — {r.brief?.garmentType}</p>
                  <p className="text-xs text-[#4A4F5B]">{formatDate(r.createdAt, false)}</p>
                </div>
              ),
            },
            {
              key: 'buyer',
              label: 'Buyer',
              render: (r) => r.buyer?.fullName || '[BUYER]',
            },
            {
              key: 'status',
              label: 'Stage',
              render: (r) => <Badge status={r.status} />,
            },
            {
              key: 'action',
              label: 'Action',
              render: (r) => (
                <Link
                  to={`/seller/custom/${r._id}`}
                  className="inline-flex min-h-[44px] items-center rounded-[8px] bg-[#1F2F5C] px-3.5 text-xs font-semibold text-white"
                >
                  Open
                </Link>
              ),
            },
          ]}
        />
      )}
    </div>
  );
}
