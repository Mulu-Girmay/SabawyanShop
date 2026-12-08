import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { rentalsApi } from '../api';
import {
  Badge,
  Card,
  EmptyState,
  PageHeader,
  PriceTag,
  Select,
  CardListSkeleton,
} from '../../../shared/components';
import { formatDate } from '../../../shared/utils/formatters';

export default function MyRentalsPage() {
  const [bookings, setBookings] = useState([]);
  const [status, setStatus] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    setLoading(true);
    setError('');
    rentalsApi
      .getBookings({ role: 'renter', ...(status && { status }) })
      .then((res) => setBookings(res.data || []))
      .catch((err) => setError(err.message || 'Could not load rentals'))
      .finally(() => setLoading(false));
  }, [status]);

  return (
    <div>
      <PageHeader
        title="My rentals"
        subtitle="Manage bookings, handover/return checklists, and security deposits."
        actions={
          <Select
            aria-label="Filter rentals by status"
            value={status}
            onChange={(e) => setStatus(e.target.value)}
            options={[
              { value: '', label: 'All statuses' },
              { value: 'requested', label: 'Requested' },
              { value: 'approved', label: 'Approved' },
              { value: 'paid', label: 'Paid' },
              { value: 'handed_over', label: 'Handed over' },
              { value: 'active', label: 'Active' },
              { value: 'returned', label: 'Returned' },
              { value: 'completed', label: 'Completed' },
              { value: 'disputed', label: 'Disputed' },
            ]}
          />
        }
      />

      {loading ? (
        <CardListSkeleton rows={4} />
      ) : error ? (
        <EmptyState title="Rentals unavailable" description={error} />
      ) : bookings.length === 0 ? (
        <EmptyState
          title="No rental bookings yet"
          action={
            <Link
              to="/shop?mode=rent"
              className="inline-flex min-h-[44px] items-center rounded-[8px] bg-[#1F2F5C] px-4 text-sm font-semibold text-white"
            >
              Browse rentable items
            </Link>
          }
        />
      ) : (
        <div className="space-y-3">
          {bookings.map((b) => (
            <Card key={b._id} className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-heading font-semibold text-[#1F2F5C]">
                    #{b.bookingNumber} — {b.listing?.title || '[LISTING]'}
                  </span>
                  <Badge status={b.status} />
                  <Badge tone="rent">Deposit: {b.depositStatus}</Badge>
                </div>
                <p className="mt-1 text-xs text-[#4A4F5B]">
                  {formatDate(b.startDate)} – {formatDate(b.endDate)}
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-3">
                <PriceTag amount={b.total} />
                <Link
                  to={`/account/rentals/${b._id}`}
                  className="inline-flex min-h-[44px] items-center rounded-[8px] border border-[#DDD6C5] px-3.5 text-xs font-semibold text-[#1C2230]"
                >
                  Open rental
                </Link>
              </div>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
