import { useEffect, useState } from 'react';
import toast from 'react-hot-toast';
import { adminApi } from '../api';
import {
  Badge,
  Button,
  Card,
  EmptyState,
  Input,
  PageHeader,
  PriceTag,
  Select,
  Table,
  TableSkeleton,
} from '../../../shared/components';

export default function FinancePage() {
  const [entries, setEntries] = useState([]);
  const [summary, setSummary] = useState({ owed: { totalAmount: 0 }, settled: { totalAmount: 0 } });
  const [status, setStatus] = useState('owed');
  const [feeRate, setFeeRate] = useState('0.05');
  const [vatRate, setVatRate] = useState('0.15');
  const [loading, setLoading] = useState(true);

  const load = () => {
    setLoading(true);
    Promise.all([
      adminApi.getFeeLedger({ ...(status && { status }) }),
      adminApi.getSettings().catch(() => ({ data: {} })),
    ])
      .then(([fRes, sRes]) => {
        setEntries(fRes.data || []);
        if (fRes.summary) setSummary(fRes.summary);
        if (sRes.data?.platformFeeRate !== undefined) setFeeRate(String(sRes.data.platformFeeRate));
        if (sRes.data?.vatRate !== undefined) setVatRate(String(sRes.data.vatRate));
      })
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    load();
  }, [status]);

  const saveRates = async (e) => {
    e.preventDefault();
    try {
      await adminApi.updateSetting('platformFeeRate', Number(feeRate));
      await adminApi.updateSetting('vatRate', Number(vatRate));
      toast.success('Fee and VAT rates updated');
    } catch (err) {
      toast.error(err.message || 'Could not update rates');
    }
  };

  const handleSettle = async (entryId) => {
    try {
      await adminApi.settleFee(entryId, { settlementReference: 'ADMIN-SETTLED' });
      toast.success('Fee entry marked settled');
      load();
    } catch (err) {
      toast.error(err.message || 'Could not settle fee');
    }
  };

  const handleExportCsv = async () => {
    try {
      const res = await adminApi.exportReconciliation({ format: 'json', ...(status && { status }) });
      const ledger = res.data?.ledger || [];
      const header = 'id,seller,refType,refNumber,baseAmount,feeRate,feeAmount,status\n';
      const rows = ledger
        .map((e) => `${e._id},${e.seller?.username || ''},${e.refType},${e.refNumber},${e.baseAmount},${e.feeRate},${e.feeAmount},${e.status}`)
        .join('\n');
      const blob = new Blob([header + rows], { type: 'text/csv;charset=utf-8;' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = 'admin-reconciliation.csv';
      a.click();
      URL.revokeObjectURL(url);
    } catch (err) {
      toast.error(err.message || 'Export failed');
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Finance & fee ledger"
        subtitle="Configure platform commission rates, track seller fee ledgers, and export reconciliations."
        actions={
          <Button variant="outline" onClick={handleExportCsv}>
            Export reconciliation CSV
          </Button>
        }
      />

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <Card>
          <p className="text-xs font-medium text-[#4A4F5B]">Total fees owed by sellers</p>
          <p className="mt-2 font-heading text-2xl font-bold text-[#8A5A12]">
            <PriceTag amount={summary.owed?.totalAmount ?? 0} />
          </p>
        </Card>
        <Card>
          <p className="text-xs font-medium text-[#4A4F5B]">Total fees settled</p>
          <p className="mt-2 font-heading text-2xl font-bold text-[#2F7D6D]">
            <PriceTag amount={summary.settled?.totalAmount ?? 0} />
          </p>
        </Card>
      </div>

      <Card>
        <form onSubmit={saveRates} className="grid grid-cols-1 gap-3 sm:grid-cols-3">
          <Input
            label="Global platform fee rate (0.05 = 5%)"
            type="number"
            step="0.01"
            min="0"
            max="1"
            value={feeRate}
            onChange={(e) => setFeeRate(e.target.value)}
          />
          <Input
            label="VAT rate (0.15 = 15%)"
            type="number"
            step="0.01"
            min="0"
            max="1"
            value={vatRate}
            onChange={(e) => setVatRate(e.target.value)}
          />
          <div className="flex items-end">
            <Button type="submit" className="w-full">Save rates</Button>
          </div>
        </form>
      </Card>

      <div className="flex justify-end">
        <div className="w-48">
          <Select
            aria-label="Filter fee entries"
            value={status}
            onChange={(e) => setStatus(e.target.value)}
            options={[
              { value: 'owed', label: 'Owed' },
              { value: 'settled', label: 'Settled' },
              { value: '', label: 'All entries' },
            ]}
          />
        </div>
      </div>

      {loading ? (
        <TableSkeleton rows={5} />
      ) : entries.length === 0 ? (
        <EmptyState title="No fee ledger entries in this filter" />
      ) : (
        <Table
          rows={entries}
          columns={[
            {
              key: 'seller',
              label: 'Seller',
              render: (e) => e.seller?.sellerProfile?.shopName || e.seller?.fullName || '[SELLER]',
            },
            {
              key: 'ref',
              label: 'Reference',
              render: (e) => `${e.refType} #${e.refNumber}`,
            },
            {
              key: 'feeAmount',
              label: 'Fee Owed',
              render: (e) => <PriceTag amount={e.feeAmount} />,
            },
            {
              key: 'status',
              label: 'Status',
              render: (e) => <Badge status={e.status} />,
            },
            {
              key: 'action',
              label: 'Action',
              render: (e) =>
                e.status === 'owed' ? (
                  <Button variant="success" onClick={() => handleSettle(e._id)}>
                    Mark settled
                  </Button>
                ) : (
                  <span className="text-xs text-[#4A4F5B]">Settled</span>
                ),
            },
          ]}
        />
      )}
    </div>
  );
}
