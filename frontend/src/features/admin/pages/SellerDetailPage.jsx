import { useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';
import toast from 'react-hot-toast';
import { adminApi } from '../api';
import {
  Badge,
  Button,
  Card,
  AdminEntitySkeleton,
  EmptyState,
  Input,
  PageHeader,
} from '../../../shared/components';
import { formatETB } from '../../../shared/utils/formatters';

export default function SellerDetailPage() {
  const { id } = useParams();
  const [seller, setSeller] = useState(null);
  const [fees, setFees] = useState([]);
  const [feeOverride, setFeeOverride] = useState('');
  const [loading, setLoading] = useState(true);

  const load = () => {
    setLoading(true);
    Promise.all([
      adminApi.getUser(id),
      adminApi.getFeeLedger({ sellerId: id }).catch(() => ({ data: [] })),
    ])
      .then(([uRes, fRes]) => {
        setSeller(uRes.data);
        setFees(fRes.data || []);
        if (uRes.data?.sellerProfile?.feeOverride !== undefined) {
          setFeeOverride(String(uRes.data.sellerProfile.feeOverride));
        }
      })
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    load();
  }, [id]);

  const saveOverride = async (e) => {
    e.preventDefault();
    try {
      await adminApi.reviewSeller(id, {
        decision: seller?.sellerProfile?.verificationStatus || 'approved',
        feeOverride: feeOverride === '' ? null : Number(feeOverride),
      });
      toast.success('Commission rate updated');
      load();
    } catch (err) {
      toast.error(err.message || 'Update failed');
    }
  };

  if (loading) return <AdminEntitySkeleton />;
  if (!seller) return <EmptyState title="Seller not found" />;

  return (
    <div className="space-y-6">
      <PageHeader
        title={seller.sellerProfile?.shopName || seller.fullName}
        subtitle={`Owner: ${seller.fullName} (${seller.email || seller.phone})`}
        actions={<Badge status={seller.sellerProfile?.verificationStatus || 'pending'} />}
      />

      <Card>
        <form onSubmit={saveOverride} className="flex flex-wrap items-end gap-3">
          <div className="w-60">
            <Input
              label="Commission override (0.00 - 1.00, blank = global)"
              type="number"
              step="0.01"
              min="0"
              max="1"
              value={feeOverride}
              onChange={(e) => setFeeOverride(e.target.value)}
            />
          </div>
          <Button type="submit">Save fee override</Button>
        </form>
      </Card>

      <Card className="space-y-3">
        <h2 className="font-heading text-lg font-semibold text-[#1F2F5C]">Fee ledger entries</h2>
        {fees.length === 0 ? (
          <p className="text-sm text-[#4A4F5B]">No fee ledger entries yet.</p>
        ) : (
          <div className="divide-y divide-[#EDE5D4] text-sm">
            {fees.map((f) => (
              <div key={f._id} className="flex items-center justify-between py-2.5">
                <span>{f.refType} #{f.refNumber}</span>
                <div className="flex items-center gap-3">
                  <span>{formatETB(f.feeAmount)}</span>
                  <Badge status={f.status} />
                </div>
              </div>
            ))}
          </div>
        )}
      </Card>
    </div>
  );
}
