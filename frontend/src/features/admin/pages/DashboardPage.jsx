import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { adminApi } from '../api';
import {
  Card,
  DashboardSkeleton,
  EmptyState,
  PageHeader,
} from '../../../shared/components';
import { formatETB } from '../../../shared/utils/formatters';

export default function DashboardPage() {
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    adminApi
      .getStats()
      .then((res) => setStats(res.data))
      .catch((err) => setError(err.message || 'Could not load admin dashboard'))
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <DashboardSkeleton />;
  if (error) return <EmptyState title="Admin dashboard unavailable" description={error} />;

  const o = stats?.overview || {};

  return (
    <div className="space-y-6">
      <PageHeader
        title="Admin Dashboard"
        subtitle="Platform oversight, moderation queues, and marketplace metrics."
      />

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Card>
          <p className="text-xs font-medium text-[#4A4F5B]">Active users</p>
          <p className="mt-2 font-heading text-3xl font-bold text-[#1F2F5C]">{o.totalUsers ?? '[N]'}</p>
        </Card>
        <Card>
          <p className="text-xs font-medium text-[#4A4F5B]">Approved sellers</p>
          <p className="mt-2 font-heading text-3xl font-bold text-[#2F7D6D]">{o.totalSellers ?? '[N]'}</p>
        </Card>
        <Card>
          <p className="text-xs font-medium text-[#4A4F5B]">Pending applications</p>
          <p className="mt-2 font-heading text-3xl font-bold text-[#8A5A12]">{o.pendingSellers ?? '[N]'}</p>
        </Card>
        <Card>
          <p className="text-xs font-medium text-[#4A4F5B]">Pending listings</p>
          <p className="mt-2 font-heading text-3xl font-bold text-[#134B52]">{o.pendingListings ?? '[N]'}</p>
        </Card>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <Card>
          <p className="text-xs font-medium text-[#4A4F5B]">Total GMV</p>
          <p className="mt-2 font-heading text-2xl font-bold text-[#1C2230]">
            {o.gmv ? formatETB(o.gmv.totalETB) : '[ETB]'}
          </p>
        </Card>
        <Card>
          <p className="text-xs font-medium text-[#4A4F5B]">Open disputes</p>
          <p className="mt-2 font-heading text-2xl font-bold text-[#B3433F]">{o.openDisputes ?? '[N]'}</p>
        </Card>
        <Card>
          <p className="text-xs font-medium text-[#4A4F5B]">Dispute rate</p>
          <p className="mt-2 font-heading text-2xl font-bold text-[#1C2230]">{o.disputeRatePercent ?? 0}%</p>
        </Card>
      </div>

      <Card className="space-y-3">
        <h2 className="font-heading text-lg font-semibold text-[#1F2F5C]">Moderation queues</h2>
        <div className="flex flex-wrap gap-3">
          <Link
            to="/admin/applications"
            className="inline-flex min-h-[44px] items-center rounded-[8px] bg-[#1F2F5C] px-4 text-sm font-semibold text-white"
          >
            Review seller applications ({o.pendingSellers ?? 0})
          </Link>
          <Link
            to="/admin/listings"
            className="inline-flex min-h-[44px] items-center rounded-[8px] border border-[#1F2F5C] bg-white px-4 text-sm font-semibold text-[#1F2F5C]"
          >
            Moderate listings ({o.pendingListings ?? 0})
          </Link>
          <Link
            to="/admin/categories"
            className="inline-flex min-h-[44px] items-center rounded-[8px] border border-[#DDD6C5] bg-white px-4 text-sm font-semibold text-[#1C2230]"
          >
            Manage categories
          </Link>
        </div>
      </Card>
    </div>
  );
}
