import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import toast from 'react-hot-toast';
import { catalogApi } from '../../catalog/api';
import { sellerApi } from '../api';
import {
  Badge,
  Button,
  EmptyState,
  PageHeader,
  PriceTag,
  Table,
  TableSkeleton,
} from '../../../shared/components';

export default function ListingsPage() {
  const [listings, setListings] = useState([]);
  const [loading, setLoading] = useState(true);

  const load = () => {
    setLoading(true);
    catalogApi
      .getListings({ includePending: true, limit: 50 })
      .then((res) => setListings(res.data || []))
      .catch(() => setListings([]))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    load();
  }, []);

  const handleDelete = async (id) => {
    try {
      await sellerApi.deleteListing(id);
      toast.success('Listing removed');
      load();
    } catch (err) {
      toast.error(err.message || 'Could not delete');
    }
  };

  return (
    <div>
      <PageHeader
        title="My listings"
        subtitle="Manage inventory, pricing, moderation status, and rental calendars."
        actions={
          <Link
            to="/seller/listings/new"
            className="inline-flex min-h-[44px] items-center rounded-[8px] bg-[#1F2F5C] px-4 text-sm font-semibold text-white hover:bg-[#3B5B92]"
          >
            Create listing
          </Link>
        }
      />

      {loading ? (
        <TableSkeleton rows={5} />
      ) : listings.length === 0 ? (
        <EmptyState
          title="No listings yet"
          description="Create your first cultural item for sale or rent."
          action={
            <Link
              to="/seller/listings/new"
              className="inline-flex min-h-[44px] items-center rounded-[8px] bg-[#1F2F5C] px-4 text-sm font-semibold text-white"
            >
              Create listing
            </Link>
          }
        />
      ) : (
        <Table
          rows={listings}
          columns={[
            {
              key: 'title',
              label: 'Listing',
              render: (r) => (
                <div>
                  <p className="font-semibold text-[#1C2230]">{r.title}</p>
                  <p className="text-xs text-[#4A4F5B]">{r.category}</p>
                </div>
              ),
            },
            {
              key: 'mode',
              label: 'Mode',
              render: (r) => <Badge status={r.mode || 'sale'} />,
            },
            {
              key: 'price',
              label: 'Price',
              render: (r) =>
                r.mode === 'rent' ? (
                  <PriceTag amount={r.rentalTerms?.dailyRate} suffix="/day" />
                ) : (
                  <PriceTag amount={r.price} />
                ),
            },
            {
              key: 'status',
              label: 'Moderation',
              render: (r) => <Badge status={r.moderationStatus || 'pending_review'} />,
            },
            {
              key: 'actions',
              label: 'Actions',
              render: (r) => (
                <div className="flex flex-wrap gap-2">
                  <Link
                    to={`/seller/listings/${r._id}/edit`}
                    className="inline-flex min-h-[44px] items-center rounded-[8px] border border-[#DDD6C5] px-3 text-xs font-semibold text-[#1C2230]"
                  >
                    Edit
                  </Link>
                  {['rent', 'both'].includes(r.mode) && (
                    <Link
                      to={`/seller/listings/${r._id}/availability`}
                      className="inline-flex min-h-[44px] items-center rounded-[8px] bg-[#D6ECEE] px-3 text-xs font-semibold text-[#134B52]"
                    >
                      Calendar
                    </Link>
                  )}
                  <Button variant="ghost" className="text-[#B3433F]" onClick={() => handleDelete(r._id)}>
                    Delete
                  </Button>
                </div>
              ),
            },
          ]}
        />
      )}
    </div>
  );
}
