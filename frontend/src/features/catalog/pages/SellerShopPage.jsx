import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { catalogApi } from '../api';
import { ListingCard, PageHeader, StatusBadge, EmptyState } from '../../../shared/components';

export default function SellerShopPage() {
  const { id } = useParams();
  const [seller, setSeller] = useState(null);
  const [listings, setListings] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    Promise.all([
      catalogApi.getSellerShop(id),
      catalogApi.getSellerListings(id).catch(() => ({ data: [] })),
    ])
      .then(([sRes, lRes]) => {
        setSeller(sRes.data);
        setListings(lRes.data || []);
      })
      .finally(() => setLoading(false));
  }, [id]);

  if (loading) return <p className="text-sm text-stone-500">Loading seller shop...</p>;
  if (!seller) return <EmptyState title="Seller not found" />;

  const profile = seller.sellerProfile || {};

  return (
    <div className="space-y-6">
      <PageHeader
        title={profile.shopName || seller.fullName}
        subtitle={profile.description || profile.specialty || 'Verified Cultural Artisan'}
        actions={
          <Link
            to={`/custom/new?sellerId=${seller._id}`}
            className="rounded-xl bg-emerald-800 px-4 py-2 text-sm font-semibold text-white hover:bg-emerald-900"
          >
            Request Custom Design
          </Link>
        }
      />

      <div className="flex flex-wrap items-center gap-3 rounded-xl border border-stone-200 bg-white p-4 text-sm">
        <StatusBadge status={profile.verificationStatus || 'approved'} />
        {profile.verifiedBadge && <span className="font-medium text-emerald-800">✓ Verified Seller</span>}
        <span>Rating: {(profile.ratingAvg || 0).toFixed(1)} ({profile.ratingCount || 0})</span>
        <span>Sales: {profile.totalSales || 0}</span>
        <span>Rentals: {profile.totalRentals || 0}</span>
      </div>

      {profile.vacationMode?.enabled && (
        <div className="rounded-xl border border-amber-300 bg-amber-50 p-4 text-sm text-amber-900">
          Seller is currently in vacation mode: {profile.vacationMode.message || 'Orders paused temporarily.'}
        </div>
      )}

      {listings.length === 0 ? (
        <EmptyState title="No active listings from this seller yet" />
      ) : (
        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {listings.map((item) => (
            <ListingCard key={item._id} item={item} />
          ))}
        </div>
      )}
    </div>
  );
}
