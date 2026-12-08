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

export default function RentalsPage() {
  const [bookings, setBookings] = useState([]);
  const [status, setStatus] = useState('');
  const [selected, setSelected] = useState(null);
  const [forceStatus, setForceStatus] = useState('completed');
  const [depositStatus, setDepositStatus] = useState('returned');
  const [auditNote, setAuditNote] = useState('');
  const [loading, setLoading] = useState(true);

  const load = () => {
    setLoading(true);
    adminApi
      .getTransactions({ type: 'bookings', ...(status && { status }) })
      .then((res) => setBookings(res.data || []))
      .catch(() => setBookings([]))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    load();
  }, [status]);

  const handleForce = async (e) => {
    e.preventDefault();
    if (!auditNote.trim()) return toast.error('Audit note is required');
    try {
      await adminApi.forceStatus('booking', selected._id, {
        status: forceStatus,
        depositStatus,
        note: auditNote,
      });
      toast.success('Rental updated and audit-logged');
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
        title="Rentals oversight"
        subtitle="Inspect active rentals, overdue returns, and deposit states."
        actions={
          <Select
            aria-label="Filter rental status"
            value={status}
            onChange={(e) => setStatus(e.target.value)}
            options={[
              { value: '', label: 'All statuses' },
              { value: 'requested', label: 'Requested' },
              { value: 'paid', label: 'Paid' },
              { value: 'active', label: 'Active' },
              { value: 'returned', label: 'Returned' },
              { value: 'completed', label: 'Completed' },
              { value: 'disputed', label: 'Disputed' },
            ]}
          />
        }
      />

      {loading ? (
        <TableSkeleton rows={5} />
      ) : bookings.length === 0 ? (
        <EmptyState title="No rental bookings found" />
      ) : (
        <Table
          rows={bookings}
          columns={[
            {
              key: 'booking',
              label: 'Booking',
              render: (b) => (
                <div>
                  <p className="font-semibold text-[#1F2F5C]">#{b.bookingNumber}</p>
                  <p className="text-xs text-[#4A4F5B]">{b.listing?.title || '—'}</p>
                </div>
              ),
            },
            {
              key: 'parties',
              label: 'Renter / Seller',
              render: (b) => (
                <div className="text-xs">
                  <p>Renter: {b.renter?.fullName || '—'}</p>
                  <p className="text-[#4A4F5B]">Seller: {b.seller?.fullName || '—'}</p>
                </div>
              ),
            },
            {
              key: 'dates',
              label: 'Dates',
              render: (b) => `${formatDate(b.startDate, false)} – ${formatDate(b.endDate, false)}`,
            },
            {
              key: 'deposit',
              label: 'Deposit',
              render: (b) => <Badge tone="rent">{b.depositStatus}</Badge>,
            },
            {
              key: 'status',
              label: 'Status',
              render: (b) => <Badge status={b.status} />,
            },
            {
              key: 'action',
              label: 'Detail',
              render: (b) => (
                <Button
                  variant="outline"
                  onClick={() => {
                    setSelected(b);
                    setForceStatus(b.status);
                    setDepositStatus(b.depositStatus || 'agreed');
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
        title={selected ? `Rental #${selected.bookingNumber}` : 'Rental detail'}
      >
        {selected && (
          <div className="space-y-4 text-sm">
            <Card className="space-y-1 bg-[#F6F1E7]">
              <p><strong>Rental fee:</strong> <PriceTag amount={selected.rentalFee} /></p>
              <p><strong>Deposit:</strong> <PriceTag amount={selected.deposit} /> ({selected.depositStatus})</p>
              <p><strong>Late fee accrued:</strong> <PriceTag amount={selected.lateFeeAccrued} /></p>
            </Card>

            <form onSubmit={handleForce} className="space-y-3">
              <Select
                label="Booking status"
                value={forceStatus}
                onChange={(e) => setForceStatus(e.target.value)}
                options={[
                  { value: 'requested', label: 'Requested' },
                  { value: 'approved', label: 'Approved' },
                  { value: 'paid', label: 'Paid' },
                  { value: 'active', label: 'Active' },
                  { value: 'returned', label: 'Returned' },
                  { value: 'completed', label: 'Completed' },
                  { value: 'cancelled', label: 'Cancelled' },
                  { value: 'disputed', label: 'Disputed' },
                ]}
              />
              <Select
                label="Deposit outcome"
                value={depositStatus}
                onChange={(e) => setDepositStatus(e.target.value)}
                options={[
                  { value: 'agreed', label: 'Agreed' },
                  { value: 'received', label: 'Received' },
                  { value: 'returned', label: 'Returned' },
                  { value: 'partly_kept', label: 'Partly kept' },
                ]}
              />
              <Input
                label="Audit note (required)"
                required
                value={auditNote}
                onChange={(e) => setAuditNote(e.target.value)}
              />
              <Button type="submit">Save intervention</Button>
            </form>
          </div>
        )}
      </SidePanel>
    </div>
  );
}
