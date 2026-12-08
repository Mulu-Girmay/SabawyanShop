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
  SidePanel,
  Table,
  TableSkeleton,
} from '../../../shared/components';
import { formatDate } from '../../../shared/utils/formatters';

export default function OrdersPage() {
  const [orders, setOrders] = useState([]);
  const [status, setStatus] = useState('');
  const [selected, setSelected] = useState(null);
  const [forceStatus, setForceStatus] = useState('completed');
  const [auditNote, setAuditNote] = useState('');
  const [loading, setLoading] = useState(true);

  const load = () => {
    setLoading(true);
    adminApi
      .getTransactions({ type: 'orders', ...(status && { status }) })
      .then((res) => setOrders(res.data || []))
      .catch(() => setOrders([]))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    load();
  }, [status]);

  const handleForceStatus = async (e) => {
    e.preventDefault();
    if (!auditNote.trim()) {
      return toast.error('An audit note is required');
    }
    try {
      await adminApi.forceStatus('order', selected._id, {
        status: forceStatus,
        note: auditNote,
      });
      toast.success('Order status updated and audit-logged');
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
        title="Orders oversight"
        subtitle="Inspect all marketplace purchase orders and record admin status interventions."
        actions={
          <Select
            aria-label="Filter by order status"
            value={status}
            onChange={(e) => setStatus(e.target.value)}
            options={[
              { value: '', label: 'All statuses' },
              { value: 'pending', label: 'Pending' },
              { value: 'paid', label: 'Paid' },
              { value: 'shipped', label: 'Shipped' },
              { value: 'delivered', label: 'Delivered' },
              { value: 'completed', label: 'Completed' },
              { value: 'cancelled', label: 'Cancelled' },
              { value: 'refunded', label: 'Refunded' },
            ]}
          />
        }
      />

      {loading ? (
        <TableSkeleton rows={5} />
      ) : orders.length === 0 ? (
        <EmptyState title="No orders found" />
      ) : (
        <Table
          rows={orders}
          columns={[
            {
              key: 'orderNumber',
              label: 'Order',
              render: (o) => (
                <div>
                  <p className="font-semibold text-[#1F2F5C]">#{o.orderNumber}</p>
                  <p className="text-xs text-[#4A4F5B]">{formatDate(o.createdAt, false)}</p>
                </div>
              ),
            },
            {
              key: 'parties',
              label: 'Buyer / Seller',
              render: (o) => (
                <div className="text-xs">
                  <p>Buyer: {o.buyer?.fullName || '—'}</p>
                  <p className="text-[#4A4F5B]">Seller: {o.seller?.fullName || '—'}</p>
                </div>
              ),
            },
            {
              key: 'total',
              label: 'Total',
              render: (o) => <PriceTag amount={o.total} />,
            },
            {
              key: 'status',
              label: 'Status',
              render: (o) => <Badge status={o.status} />,
            },
            {
              key: 'action',
              label: 'Detail',
              render: (o) => (
                <Button
                  variant="outline"
                  onClick={() => {
                    setSelected(o);
                    setForceStatus(o.status);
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
        title={selected ? `Order #${selected.orderNumber}` : 'Order detail'}
      >
        {selected && (
          <div className="space-y-4 text-sm">
            <Card className="space-y-1 bg-[#F6F1E7]">
              <p><strong>Status:</strong> <Badge status={selected.status} /></p>
              <p><strong>Payment status:</strong> <Badge status={selected.paymentStatus} /></p>
              <p><strong>Payment method:</strong> {selected.paymentMethod}</p>
              <p><strong>Total:</strong> <PriceTag amount={selected.total} /></p>
            </Card>

            <form onSubmit={handleForceStatus} className="space-y-3">
              <h3 className="font-heading text-base font-semibold text-[#1F2F5C]">
                Force status change (audit-logged)
              </h3>
              <Select
                label="New status"
                value={forceStatus}
                onChange={(e) => setForceStatus(e.target.value)}
                options={[
                  { value: 'pending', label: 'Pending' },
                  { value: 'paid', label: 'Paid' },
                  { value: 'confirmed', label: 'Confirmed' },
                  { value: 'shipped', label: 'Shipped' },
                  { value: 'delivered', label: 'Delivered' },
                  { value: 'completed', label: 'Completed' },
                  { value: 'cancelled', label: 'Cancelled' },
                  { value: 'refunded', label: 'Refunded' },
                ]}
              />
              <Input
                label="Audit note (required)"
                required
                value={auditNote}
                onChange={(e) => setAuditNote(e.target.value)}
                placeholder="Reason for admin intervention"
              />
              <Button type="submit">Apply status</Button>
            </form>
          </div>
        )}
      </SidePanel>
    </div>
  );
}
