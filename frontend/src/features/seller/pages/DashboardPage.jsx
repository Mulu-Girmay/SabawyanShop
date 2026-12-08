import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { sellerApi } from '../api';
import {
  Card,
  DashboardSkeleton,
  EmptyState,
  PageHeader,
  Table,
} from '../../../shared/components';
import { formatETB } from '../../../shared/utils/formatters';

export default function DashboardPage() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    sellerApi
      .getDashboard()
      .then((res) => setData(res.data))
      .catch((err) => setError(err.message || 'Could not load seller dashboard'))
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <DashboardSkeleton />;
  if (error) return <EmptyState title="Dashboard unavailable" description={error} />;

  const pending = data?.pendingActions || {};
  const actionRows = [];

  if ((data?.alerts?.upcomingReturns || []).length > 0) {
    for (const r of data.alerts.upcomingReturns) {
      actionRows.push({
        _id: `ret-${r._id}`,
        item: r.listing?.title || '[ITEM NAME]',
        type: 'Rental return',
        typeCls: 'text-[#134B52] font-medium',
        due: r.endDate ? new Date(r.endDate).toLocaleDateString() : '[DATE]',
        to: `/seller/rentals/${r._id}`,
        cta: 'Inspect',
      });
    }
  }
  if (pending.ordersToProcess > 0) {
    actionRows.push({
      _id: 'orders',
      item: `${pending.ordersToProcess} order(s)`,
      type: 'Payment',
      typeCls: 'text-[#1F2F5C] font-medium',
      due: 'Today',
      to: '/seller/orders',
      cta: 'Confirm receipt',
    });
  }
  if (pending.customRequestsPending > 0) {
    actionRows.push({
      _id: 'custom',
      item: `${pending.customRequestsPending} custom request(s)`,
      type: 'Custom quote',
      typeCls: 'text-[#8A5A12] font-medium',
      due: 'Pending',
      to: '/seller/custom',
      cta: 'Send quote',
    });
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title="Dashboard"
        actions={
          <Link
            to="/seller/listings/new"
            className="inline-flex min-h-[44px] items-center rounded-[8px] bg-[#1F2F5C] px-4 text-sm font-semibold text-white hover:bg-[#3B5B92]"
          >
            New listing
          </Link>
        }
      />

      {/* 4 KPI cards matching Seller Dashboard screenshot */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Card>
          <p className="text-xs font-medium text-[#4A4F5B]">Orders to confirm</p>
          <p className="mt-2 font-heading text-3xl font-bold text-[#1F2F5C]">
            {pending.ordersToProcess ?? '[N]'}
          </p>
        </Card>
        <Card>
          <p className="text-xs font-medium text-[#4A4F5B]">Active rentals</p>
          <p className="mt-2 font-heading text-3xl font-bold text-[#134B52]">
            {data?.rentalsCount ?? '[N]'}
          </p>
        </Card>
        <Card>
          <p className="text-xs font-medium text-[#4A4F5B]">Custom requests</p>
          <p className="mt-2 font-heading text-3xl font-bold text-[#8A5A12]">
            {data?.customOrdersCount ?? '[N]'}
          </p>
        </Card>
        <Card>
          <p className="text-xs font-medium text-[#4A4F5B]">Platform fees owed</p>
          <p className="mt-2 font-heading text-3xl font-bold text-[#1C2230]">
            {data?.feeLedgerSummary ? formatETB(data.feeLedgerSummary.owedETB) : '[ETB]'}
          </p>
        </Card>
      </div>

      {/* Needs your action table */}
      <Card className="space-y-4">
        <h2 className="font-heading text-lg font-semibold text-[#1F2F5C]">Needs your action</h2>
        <Table
          columns={[
            { key: 'item', label: 'Item' },
            {
              key: 'type',
              label: 'Type',
              render: (r) => <span className={r.typeCls}>{r.type}</span>,
            },
            { key: 'due', label: 'Due' },
            {
              key: 'action',
              label: 'Action',
              render: (r) => (
                <Link
                  to={r.to}
                  className="inline-flex min-h-[44px] items-center justify-center rounded-[8px] bg-[#1F2F5C] px-4 text-xs font-semibold text-white hover:bg-[#3B5B92]"
                >
                  {r.cta}
                </Link>
              ),
            },
          ]}
          rows={actionRows}
          empty={<p className="py-4 text-sm text-[#4A4F5B]">No pending actions right now.</p>}
        />
      </Card>
    </div>
  );
}
