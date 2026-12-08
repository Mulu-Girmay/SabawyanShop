import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { adminApi } from '../api';
import { Badge, EmptyState, PageHeader, Table, TableSkeleton } from '../../../shared/components';

export default function SellersPage() {
  const [sellers, setSellers] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    adminApi
      .getSellerApplications()
      .then((res) => setSellers(res.data || []))
      .catch(() => setSellers([]))
      .finally(() => setLoading(false));
  }, []);

  return (
    <div>
      <PageHeader
        title="Sellers"
        subtitle="Manage approved sellers, verification badges, and commission overrides."
      />

      {loading ? (
        <TableSkeleton rows={5} />
      ) : sellers.length === 0 ? (
        <EmptyState title="No sellers found" />
      ) : (
        <Table
          rows={sellers}
          columns={[
            {
              key: 'shop',
              label: 'Shop',
              render: (s) => (
                <div>
                  <p className="font-semibold">{s.sellerProfile?.shopName || s.fullName}</p>
                  <p className="text-xs text-[#4A4F5B]">{s.email || s.phone}</p>
                </div>
              ),
            },
            {
              key: 'status',
              label: 'Status',
              render: (s) => <Badge status={s.sellerProfile?.verificationStatus || 'pending'} />,
            },
            {
              key: 'fee',
              label: 'Fee Override',
              render: (s) =>
                s.sellerProfile?.feeOverride !== undefined
                  ? `${Math.round(s.sellerProfile.feeOverride * 100)}%`
                  : 'Default',
            },
            {
              key: 'detail',
              label: 'Detail',
              render: (s) => (
                <Link
                  to={`/admin/sellers/${s._id}`}
                  className="inline-flex min-h-[44px] items-center rounded-[8px] border border-[#DDD6C5] px-3 text-xs font-semibold text-[#1F2F5C]"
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
