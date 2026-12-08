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
  Select,
  SidePanel,
  Table,
  TableSkeleton,
} from '../../../shared/components';
import { formatDate } from '../../../shared/utils/formatters';

export default function CustomOrdersPage() {
  const [items, setItems] = useState([]);
  const [status, setStatus] = useState('');
  const [selected, setSelected] = useState(null);
  const [forceStatus, setForceStatus] = useState('completed');
  const [auditNote, setAuditNote] = useState('');
  const [loading, setLoading] = useState(true);

  const load = () => {
    setLoading(true);
    adminApi
      .getTransactions({ type: 'custom_requests', ...(status && { status }) })
      .then((res) => setItems(res.data || []))
      .catch(() => setItems([]))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    load();
  }, [status]);

  const handleForce = async (e) => {
    e.preventDefault();
    if (!auditNote.trim()) return toast.error('Audit note is required');
    try {
      await adminApi.forceStatus('custom_request', selected._id, {
        status: forceStatus,
        note: auditNote,
      });
      toast.success('Custom request updated');
      setSelected(null);
      setAuditNote('');
      load();
    } catch (err) {
      toast.error(err.message || 'Action failed');
    }
  };

  return (
    <div className="space-y-4">
      <PageHeader
        title="Custom orders oversight"
        subtitle="Inspect custom briefs, design approvals, production stages, and deadline risks."
        actions={
          <Select
            aria-label="Filter custom order stage"
            value={status}
            onChange={(e) => setStatus(e.target.value)}
            options={[
              { value: '', label: 'All stages' },
              { value: 'request_submitted', label: 'Submitted' },
              { value: 'design_in_progress', label: 'Design in progress' },
              { value: 'quote_sent', label: 'Quote sent' },
              { value: 'deposit_paid', label: 'Deposit paid' },
              { value: 'in_production', label: 'In production' },
              { value: 'completed', label: 'Completed' },
              { value: 'disputed', label: 'Disputed' },
            ]}
          />
        }
      />

      {loading ? (
        <TableSkeleton rows={5} />
      ) : items.length === 0 ? (
        <EmptyState title="No custom orders found" />
      ) : (
        <Table
          rows={items}
          columns={[
            {
              key: 'req',
              label: 'Request',
              render: (r) => (
                <div>
                  <p className="font-semibold text-[#1F2F5C]">#{r.requestNumber}</p>
                  <p className="text-xs text-[#4A4F5B]">{r.brief?.garmentType}</p>
                </div>
              ),
            },
            {
              key: 'parties',
              label: 'Buyer / Seller',
              render: (r) => (
                <div className="text-xs">
                  <p>Buyer: {r.buyer?.fullName || '—'}</p>
                  <p className="text-[#4A4F5B]">Seller: {r.seller?.fullName || '—'}</p>
                </div>
              ),
            },
            {
              key: 'created',
              label: 'Created',
              render: (r) => formatDate(r.createdAt, false),
            },
            {
              key: 'status',
              label: 'Stage',
              render: (r) => <Badge status={r.status} />,
            },
            {
              key: 'action',
              label: 'Detail',
              render: (r) => (
                <Button
                  variant="outline"
                  onClick={() => {
                    setSelected(r);
                    setForceStatus(r.status);
                  }}
                >
                  Inspect
                </Button>
              ),
            },
          ]}
        />
      )}

      <SidePanel
        open={Boolean(selected)}
        onClose={() => setSelected(null)}
        title={selected ? `Custom #${selected.requestNumber}` : 'Custom order detail'}
      >
        {selected && (
          <div className="space-y-4 text-sm">
            <Card className="space-y-1 bg-[#F6F1E7]">
              <p><strong>Garment:</strong> {selected.brief?.garmentType}</p>
              <p><strong>Culture:</strong> {selected.brief?.cultureOrStyle || '—'}</p>
              <p><strong>Deposit status:</strong> {selected.depositStatus}</p>
              {selected.deadlineAtRisk?.flagged && (
                <p className="font-semibold text-[#B3433F]">
                  Deadline risk flagged: {selected.deadlineAtRisk.note}
                </p>
              )}
            </Card>

            <form onSubmit={handleForce} className="space-y-3">
              <Select
                label="Stage"
                value={forceStatus}
                onChange={(e) => setForceStatus(e.target.value)}
                options={[
                  { value: 'request_submitted', label: 'Submitted' },
                  { value: 'under_review', label: 'Under review' },
                  { value: 'design_in_progress', label: 'Design in progress' },
                  { value: 'quote_sent', label: 'Quote sent' },
                  { value: 'quote_accepted', label: 'Quote accepted' },
                  { value: 'deposit_paid', label: 'Deposit paid' },
                  { value: 'in_production', label: 'In production' },
                  { value: 'ready', label: 'Ready' },
                  { value: 'delivered', label: 'Delivered' },
                  { value: 'completed', label: 'Completed' },
                  { value: 'cancelled', label: 'Cancelled' },
                  { value: 'disputed', label: 'Disputed' },
                ]}
              />
              <Input
                label="Audit note (required)"
                required
                value={auditNote}
                onChange={(e) => setAuditNote(e.target.value)}
              />
              <Button type="submit">Apply stage</Button>
            </form>
          </div>
        )}
      </SidePanel>
    </div>
  );
}
