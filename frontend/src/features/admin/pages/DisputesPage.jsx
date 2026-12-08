import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { disputesApi } from '../../disputes/api';
import {
  Badge,
  Card,
  EmptyState,
  PageHeader,
  Select,
  Table,
  TableSkeleton,
} from '../../../shared/components';
import { formatDate } from '../../../shared/utils/formatters';

export default function DisputesPage() {
  const [disputes, setDisputes] = useState([]);
  const [status, setStatus] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const load = () => {
    setLoading(true);
    setError('');
    disputesApi
      .getDisputes({ ...(status && { status }) })
      .then((res) => setDisputes(res.data || []))
      .catch((err) => {
        setDisputes([]);
        setError(err.message || 'Could not load disputes');
      })
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    load();
  }, [status]);

  const openCount = disputes.filter((d) => d.status === 'open').length;
  const reviewCount = disputes.filter((d) => d.status === 'under_review').length;
  const resolvedCount = disputes.filter((d) => d.status === 'resolved').length;

  return (
    <div className="space-y-5">
      <PageHeader
        title="Disputes queue"
        subtitle="Review buyer and seller evidence, inspect transaction chats, and record non-custodial resolutions."
        actions={
          <Select
            aria-label="Filter disputes by status"
            value={status}
            onChange={(e) => setStatus(e.target.value)}
            options={[
              { value: '', label: 'All statuses' },
              { value: 'open', label: 'Open' },
              { value: 'under_review', label: 'Under review' },
              { value: 'resolved', label: 'Resolved' },
            ]}
          />
        }
      />

      <div className="grid gap-4 sm:grid-cols-3">
        <Card>
          <p className="text-xs text-[#4A4F5B]">Open cases</p>
          <p className="mt-1 font-heading text-2xl font-bold text-[#B3433F]">{openCount}</p>
        </Card>
        <Card>
          <p className="text-xs text-[#4A4F5B]">Under review</p>
          <p className="mt-1 font-heading text-2xl font-bold text-[#8A5A12]">{reviewCount}</p>
        </Card>
        <Card>
          <p className="text-xs text-[#4A4F5B]">Resolved (loaded)</p>
          <p className="mt-1 font-heading text-2xl font-bold text-[#2F7D6D]">{resolvedCount}</p>
        </Card>
      </div>

      {error && <Card className="border-[#B3433F] text-sm text-[#B3433F]">{error}</Card>}

      {loading ? (
        <TableSkeleton rows={5} />
      ) : disputes.length === 0 ? (
        <EmptyState title="No disputes found" body="No cases match the selected status filter." />
      ) : (
        <Table
          rows={disputes}
          columns={[
            {
              key: 'disputeNumber',
              header: 'Dispute',
              render: (d) => (
                <div>
                  <p className="font-semibold text-[#1F2F5C]">
                    #{d.disputeNumber || d._id.slice(-6)}
                  </p>
                  <p className="text-xs text-[#4A4F5B]">{formatDate(d.createdAt)}</p>
                </div>
              ),
            },
            {
              key: 'parties',
              header: 'Parties',
              render: (d) => (
                <div className="text-xs">
                  <p className="font-medium text-[#1C2230]">
                    {d.openedBy?.fullName || d.openedBy?.username || '[OPENED BY]'}
                  </p>
                  <p className="text-[#4A4F5B]">
                    vs {d.againstUser?.fullName || d.againstUser?.username || '[AGAINST]'}
                  </p>
                </div>
              ),
            },
            {
              key: 'category',
              header: 'Category & Ref',
              render: (d) => (
                <div className="flex flex-wrap gap-1.5">
                  <Badge tone="neutral">{String(d.refType || '').replace('_', ' ')}</Badge>
                  <Badge tone="warning">{String(d.category || 'other').replace('_', ' ')}</Badge>
                </div>
              ),
            },
            {
              key: 'status',
              header: 'Status',
              render: (d) => <Badge status={d.status} />,
            },
            {
              key: 'actions',
              header: 'Action',
              render: (d) => (
                <Link
                  to={`/admin/disputes/${d._id}`}
                  className="inline-flex min-h-[44px] items-center rounded-[8px] border border-[#DDD6C5] bg-white px-3 text-xs font-semibold text-[#1F2F5C] hover:bg-[#EDE5D4]"
                >
                  Inspect & resolve
                </Link>
              ),
            },
          ]}
        />
      )}
    </div>
  );
}
