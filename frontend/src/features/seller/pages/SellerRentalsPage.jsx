import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { rentalsApi } from '../../rentals/api';
import {
  Badge,
  Calendar,
  EmptyState,
  PageHeader,
  PriceTag,
  Select,
  Table,
  TableSkeleton,
  Tabs,
} from '../../../shared/components';
import { formatDate } from '../../../shared/utils/formatters';

const VIEW_TABS = [
  { id: 'list', label: 'Bookings list' },
  { id: 'calendar', label: 'Calendar view' },
];

export default function SellerRentalsPage() {
  const [bookings, setBookings] = useState([]);
  const [tab, setTab] = useState('list');
  const [status, setStatus] = useState('');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    setLoading(true);
    rentalsApi
      .getBookings({ role: 'seller', ...(status && { status }) })
      .then((res) => setBookings(res.data || []))
      .catch(() => setBookings([]))
      .finally(() => setLoading(false));
  }, [status]);

  const bookedRanges = bookings
    .filter((b) => !['cancelled'].includes(b.status))
    .map((b) => ({ startDate: b.startDate, endDate: b.endDate }));

  return (
    <div className="space-y-4">
      <PageHeader
        title="Rentals"
        subtitle="Approve booking requests, track handovers, inspect returns, and settle deposits."
        actions={
          <Select
            aria-label="Filter rental status"
            value={status}
            onChange={(e) => setStatus(e.target.value)}
            options={[
              { value: '', label: 'All statuses' },
              { value: 'requested', label: 'Requested' },
              { value: 'approved', label: 'Approved' },
              { value: 'paid', label: 'Paid' },
              { value: 'handed_over', label: 'Handed over' },
              { value: 'active', label: 'Active' },
              { value: 'returned', label: 'Returned (needs inspection)' },
              { value: 'completed', label: 'Completed' },
              { value: 'disputed', label: 'Disputed' },
            ]}
          />
        }
      />

      <Tabs tabs={VIEW_TABS} active={tab} onChange={setTab} />

      {loading ? (
        <TableSkeleton rows={5} />
      ) : tab === 'calendar' ? (
        <Calendar bookedRanges={bookedRanges} />
      ) : bookings.length === 0 ? (
        <EmptyState title="No rental bookings yet" />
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
                  <p className="text-xs text-[#4A4F5B]">{b.listing?.title}</p>
                </div>
              ),
            },
            {
              key: 'renter',
              label: 'Renter',
              render: (b) => b.renter?.fullName || '[RENTER]',
            },
            {
              key: 'dates',
              label: 'Dates',
              render: (b) => `${formatDate(b.startDate, false)} – ${formatDate(b.endDate, false)}`,
            },
            {
              key: 'deposit',
              label: 'Deposit',
              render: (b) => (
                <div className="space-y-1">
                  <PriceTag amount={b.deposit} />
                  <div><Badge tone="rent">{b.depositStatus}</Badge></div>
                </div>
              ),
            },
            {
              key: 'status',
              label: 'Status',
              render: (b) => <Badge status={b.status} />,
            },
            {
              key: 'action',
              label: 'Action',
              render: (b) => (
                <Link
                  to={`/seller/rentals/${b._id}`}
                  className="inline-flex min-h-[44px] items-center rounded-[8px] bg-[#1F2F5C] px-3.5 text-xs font-semibold text-white"
                >
                  Manage
                </Link>
              ),
            },
          ]}
        />
      )}
    </div>
  );
}
