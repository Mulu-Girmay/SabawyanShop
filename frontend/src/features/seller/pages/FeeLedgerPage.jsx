import { useEffect, useState } from 'react';
import { sellerApi } from '../api';
import {
  Badge,
  Button,
  Card,
  EmptyState,
  PageHeader,
  PriceTag,
  Select,
  Table,
  TableSkeleton,
} from '../../../shared/components';
import { formatDate } from '../../../shared/utils/formatters';

export default function FeeLedgerPage() {
  const [entries, setEntries] = useState([]);
  const [summary, setSummary] = useState({ owed: { totalAmount: 0 }, settled: { totalAmount: 0 } });
  const [status, setStatus] = useState('');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    setLoading(true);
    sellerApi
      .getFees({ ...(status && { status }) })
      .then((res) => {
        setEntries(res.data || []);
        if (res.summary) setSummary(res.summary);
      })
      .catch(() => setEntries([]))
      .finally(() => setLoading(false));
  }, [status]);

  const exportCsv = () => {
    const header = 'RefType,RefNumber,BaseAmountETB,FeeRate,FeeAmountETB,Status,CreatedAt\n';
    const rows = entries
      .map((e) => `${e.refType},${e.refNumber},${e.baseAmount},${e.feeRate},${e.feeAmount},${e.status},${e.createdAt}`)
      .join('\n');
    const blob = new Blob([header + rows], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'seller-fee-ledger.csv';
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Fee ledger"
        subtitle="Platform fees owed per completed order, rental booking, and custom order (excluding refundable deposits)."
        actions={
          <div className="flex flex-wrap gap-2">
            <Select
              aria-label="Filter fee status"
              value={status}
              onChange={(e) => setStatus(e.target.value)}
              options={[
                { value: '', label: 'All entries' },
                { value: 'owed', label: 'Owed' },
                { value: 'settled', label: 'Settled' },
                { value: 'waived', label: 'Waived' },
              ]}
            />
            <Button variant="outline" onClick={exportCsv} disabled={entries.length === 0}>
              Export CSV
            </Button>
          </div>
        }
      />

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <Card>
          <p className="text-xs font-medium text-[#4A4F5B]">Platform fees owed</p>
          <p className="mt-2 font-heading text-2xl font-bold text-[#8A5A12]">
            <PriceTag amount={summary.owed?.totalAmount ?? 0} />
          </p>
        </Card>
        <Card>
          <p className="text-xs font-medium text-[#4A4F5B]">Platform fees settled</p>
          <p className="mt-2 font-heading text-2xl font-bold text-[#2F7D6D]">
            <PriceTag amount={summary.settled?.totalAmount ?? 0} />
          </p>
        </Card>
      </div>

      {loading ? (
        <TableSkeleton rows={5} />
      ) : entries.length === 0 ? (
        <EmptyState title="No fee ledger entries yet" />
      ) : (
        <Table
          rows={entries}
          columns={[
            {
              key: 'ref',
              label: 'Reference',
              render: (e) => (
                <div>
                  <p className="font-semibold capitalize">{e.refType.replace(/_/g, ' ')} #{e.refNumber}</p>
                  <p className="text-xs text-[#4A4F5B]">{formatDate(e.createdAt, false)}</p>
                </div>
              ),
            },
            {
              key: 'baseAmount',
              label: 'Base Amount',
              render: (e) => <PriceTag amount={e.baseAmount} />,
            },
            {
              key: 'rate',
              label: 'Rate',
              render: (e) => `${Math.round((e.feeRate || 0) * 1000) / 10}%`,
            },
            {
              key: 'feeAmount',
              label: 'Platform Fee',
              render: (e) => <PriceTag amount={e.feeAmount} />,
            },
            {
              key: 'status',
              label: 'Status',
              render: (e) => <Badge status={e.status} />,
            },
          ]}
        />
      )}
    </div>
  );
}
