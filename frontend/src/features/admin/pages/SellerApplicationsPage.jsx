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
  SidePanel,
  Table,
  TableSkeleton,
} from '../../../shared/components';

export default function SellerApplicationsPage() {
  const [sellers, setSellers] = useState([]);
  const [selected, setSelected] = useState(null);
  const [reason, setReason] = useState('');
  const [loading, setLoading] = useState(true);

  const load = () => {
    setLoading(true);
    adminApi
      .getSellerApplications({ status: 'pending' })
      .then((res) => setSellers(res.data || []))
      .catch(() => setSellers([]))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    load();
  }, []);

  const handleDecision = async (decision) => {
    if ((decision === 'rejected' || decision === 'more_info_requested') && !reason.trim()) {
      return toast.error('Please enter a reason or note');
    }
    try {
      await adminApi.reviewSeller(selected._id, { decision, reason });
      toast.success(`Application ${decision.replace(/_/g, ' ')}`);
      setSelected(null);
      setReason('');
      load();
    } catch (err) {
      toast.error(err.message || 'Action failed');
    }
  };

  return (
    <div className="space-y-4">
      <PageHeader
        title="Seller applications"
        subtitle="Verify Fayda / National IDs, trade licenses, and sample photos."
      />

      {loading ? (
        <TableSkeleton rows={4} />
      ) : sellers.length === 0 ? (
        <EmptyState title="No pending seller applications" />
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
                  <p className="text-xs text-[#4A4F5B]">{s.sellerProfile?.applicantType || 'individual'}</p>
                </div>
              ),
            },
            {
              key: 'specialty',
              label: 'Specialty',
              render: (s) => s.sellerProfile?.specialty || '—',
            },
            {
              key: 'status',
              label: 'Status',
              render: (s) => <Badge status={s.sellerProfile?.verificationStatus || 'pending'} />,
            },
            {
              key: 'action',
              label: 'Action',
              render: (s) => (
                <Button onClick={() => setSelected(s)}>Review</Button>
              ),
            },
          ]}
        />
      )}

      <SidePanel
        open={Boolean(selected)}
        onClose={() => setSelected(null)}
        title={selected?.sellerProfile?.shopName || 'Application Review'}
      >
        {selected && (
          <div className="space-y-4 text-sm">
            <Card className="space-y-1 bg-[#F6F1E7]">
              <p><strong>Applicant:</strong> {selected.fullName}</p>
              <p><strong>Fayda ID:</strong> {selected.sellerProfile?.idDocsPreview?.faydaIdDecrypted || '—'}</p>
              <p><strong>National ID:</strong> {selected.sellerProfile?.idDocsPreview?.nationalIdDecrypted || '—'}</p>
              <p><strong>Trade license:</strong> {selected.sellerProfile?.idDocsPreview?.tradeLicenseNumber || '—'}</p>
            </Card>

            <Input
              label="Decision note / rejection reason"
              value={reason}
              onChange={(e) => setReason(e.target.value)}
            />

            <div className="flex flex-wrap gap-2">
              <Button variant="success" onClick={() => handleDecision('approved')}>
                Approve &amp; verify
              </Button>
              <Button variant="ochre" onClick={() => handleDecision('more_info_requested')}>
                Request info
              </Button>
              <Button variant="danger" onClick={() => handleDecision('rejected')}>
                Reject
              </Button>
            </div>
          </div>
        )}
      </SidePanel>
    </div>
  );
}
