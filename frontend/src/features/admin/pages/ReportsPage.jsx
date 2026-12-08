import { useEffect, useState } from 'react';
import toast from 'react-hot-toast';
import { adminApi } from '../api';
import { disputesApi } from '../../disputes/api';
import {
  Button,
  Card,
  EmptyState,
  PageHeader,
  PriceTag,
  Select,
  Table,
  TableSkeleton,
} from '../../../shared/components';

function escapeCsv(val) {
  const s = String(val ?? '');
  return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
}

export default function ReportsPage() {
  const [type, setType] = useState('orders');
  const [rows, setRows] = useState([]);
  const [stats, setStats] = useState(null);
  const [feeSummary, setFeeSummary] = useState({ owed: 0, settled: 0 });
  const [disputeStats, setDisputeStats] = useState({ total: 0, resolved: 0, rate: 0 });
  const [loading, setLoading] = useState(true);

  const load = () => {
    setLoading(true);
    Promise.all([
      adminApi.getReports({ type }).catch(() => ({ data: [] })),
      adminApi.getStats().catch(() => ({ data: null })),
      adminApi.getFeeLedger({}).catch(() => ({ summary: {} })),
      disputesApi.getDisputes({}).catch(() => ({ data: [] })),
      adminApi.getTransactions({ type: 'custom_requests' }).catch(() => ({ data: [] })),
    ])
      .then(([rRes, sRes, fRes, dRes, cRes]) => {
        setRows(rRes.data || []);
        const customList = cRes.data || [];
        const customGmv = customList.reduce((sum, item) => sum + (Number(item.quote?.total) || 0), 0);
        setStats({ ...(sRes.data || {}), customGmv, customCount: customList.length });

        const owed = fRes.summary?.owed?.totalAmount ?? 0;
        const settled = fRes.summary?.settled?.totalAmount ?? 0;
        setFeeSummary({ owed, settled });

        const dList = dRes.data || [];
        const resolved = dList.filter((d) => d.status === 'resolved').length;
        const rate = dList.length > 0 ? Math.round((resolved / dList.length) * 100) : 0;
        setDisputeStats({ total: dList.length, resolved, rate });
      })
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    load();
  }, [type]);

  const handleExportCsv = () => {
    if (!rows.length) {
      return toast.error('No report rows available to export');
    }
    const headers = ['Group', 'Count', 'AmountOrMetric'];
    const csvRows = [
      headers.join(','),
      ...rows.map((r) => {
        const key = typeof r._id === 'object' ? JSON.stringify(r._id) : r._id || 'all';
        const metric = r.total ?? r.rentalFee ?? r.avgPrice ?? '';
        return [escapeCsv(key), escapeCsv(r.count ?? 0), escapeCsv(metric)].join(',');
      }),
    ];
    const blob = new Blob([csvRows.join('\n')], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `sabawyan-report-${type}.csv`;
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
    toast.success(`Exported ${type} report CSV`);
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Platform reports"
        subtitle="Track GMV across buying, renting, and custom orders, fee collection, and dispute resolution rates."
        actions={
          <div className="flex flex-wrap gap-2">
            <Select
              aria-label="Select report type"
              value={type}
              onChange={(e) => setType(e.target.value)}
              options={[
                { value: 'orders', label: 'Purchase orders by status' },
                { value: 'rentals', label: 'Rentals by status' },
                { value: 'categories', label: 'Listings by category' },
                { value: 'users', label: 'User signups by month' },
              ]}
            />
            <Button variant="secondary" onClick={handleExportCsv}>
              Export CSV
            </Button>
          </div>
        }
      />

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Card>
          <p className="text-xs text-[#4A4F5B]">Purchase & rental volume</p>
          <div className="mt-1">
            <PriceTag amount={stats?.totalRevenue ?? stats?.ordersRevenue ?? 0} />
          </div>
          <p className="mt-1 text-xs text-[#4A4F5B]">
            Orders: {stats?.totalOrders ?? stats?.ordersCount ?? 0} | Bookings: {stats?.totalBookings ?? stats?.bookingsCount ?? 0}
          </p>
        </Card>
        <Card>
          <p className="text-xs text-[#4A4F5B]">Custom orders quoted GMV</p>
          <div className="mt-1">
            <PriceTag amount={stats?.customGmv ?? 0} />
          </div>
          <p className="mt-1 text-xs text-[#4A4F5B]">{stats?.customCount ?? 0} custom requests</p>
        </Card>
        <Card>
          <p className="text-xs text-[#4A4F5B]">Platform fees collected vs owed</p>
          <div className="mt-1">
            <PriceTag amount={feeSummary.settled} />
          </div>
          <p className="mt-1 text-xs text-[#8A5A12]">Owed: ETB {Number(feeSummary.owed).toLocaleString()}</p>
        </Card>
        <Card>
          <p className="text-xs text-[#4A4F5B]">Dispute resolution rate</p>
          <p className="mt-1 font-heading text-2xl font-bold text-[#2F7D6D]">
            {disputeStats.rate}%
          </p>
          <p className="mt-1 text-xs text-[#4A4F5B]">
            {disputeStats.resolved} of {disputeStats.total} resolved
          </p>
        </Card>
      </div>

      {loading ? (
        <TableSkeleton rows={5} />
      ) : rows.length === 0 ? (
        <EmptyState title="No data in this breakdown" body="Transactions will appear here once recorded." />
      ) : (
        <Table
          rows={rows.map((r, i) => ({ ...r, _rowId: i }))}
          rowKey={(r) => r._rowId}
          columns={[
            {
              key: '_id',
              header: 'Segment',
              render: (r) => (
                <span className="font-semibold text-[#1F2F5C]">
                  {typeof r._id === 'object' && r._id !== null
                    ? `${r._id.year || ''}-${String(r._id.month || '').padStart(2, '0')}`
                    : String(r._id || 'Uncategorized').replace(/_/g, ' ')}
                </span>
              ),
            },
            {
              key: 'count',
              header: 'Count',
              render: (r) => r.count ?? 0,
            },
            {
              key: 'metric',
              header: type === 'users' ? 'Notes' : 'Amount (ETB)',
              render: (r) =>
                type === 'users' ? (
                  <span className="text-xs text-[#4A4F5B]">Monthly registration cohort</span>
                ) : (
                  <PriceTag amount={r.total ?? r.rentalFee ?? r.avgPrice ?? 0} />
                ),
            },
          ]}
        />
      )}
    </div>
  );
}
