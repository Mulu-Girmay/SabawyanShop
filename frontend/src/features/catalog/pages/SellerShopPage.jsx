import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { useSelector } from 'react-redux';
import { catalogApi } from '../api';
import { Badge, Card, EmptyState, ListingCard, PageHeader, SellerShopSkeleton } from '../../../shared/components';
import { isStaffRestrictedFromBuying } from '../../../shared/utils/authRedirect';

export default function SellerShopPage() {
  const { id } = useParams();
  const user = useSelector((s) => s.auth.user);
  const restrictedToStorefront = isStaffRestrictedFromBuying(user);
  const [seller, setSeller] = useState(null);
  const [listings, setListings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    setLoading(true);
    Promise.all([
      catalogApi.getSellerShop(id),
      catalogApi.getSellerListings(id).catch(() => ({ data: [] })),
    ])
      .then(([sRes, lRes]) => {
        setSeller(sRes.data);
        setListings(lRes.data || []);
      })
      .catch((err) => setError(err.message || 'Seller shop not found'))
      .finally(() => setLoading(false));
  }, [id]);

  if (loading) return <SellerShopSkeleton />;
  if (error || !seller) return <EmptyState title="Seller not found" description={error} />;

  const profile = seller.sellerProfile || {};

  return (
    <div className="space-y-6">
      <PageHeader
        title={profile.shopName || seller.fullName}
        subtitle={profile.description || profile.specialty || '[SELLER SPECIALTY]'}
        actions={
          !restrictedToStorefront ? (
            <Link
              to={`/custom/new?sellerId=${seller._id}`}
              className="inline-flex min-h-[44px] items-center rounded-[8px] bg-[#F3E4C2] px-4 text-sm font-semibold text-[#5E3C08]"
            >
              Request custom order
            </Link>
          ) : null
        }
      />

      <Card className="flex flex-wrap items-center gap-3 text-sm">
        <Badge status={profile.verificationStatus || 'approved'} />
        {profile.verifiedBadge && <Badge tone="success">Verified seller</Badge>}
        <span>Rating: {(profile.ratingAvg || 0).toFixed(1)} ({profile.ratingCount || 0})</span>
        <span>Sales: {profile.totalSales || 0}</span>
        <span>Rentals: {profile.totalRentals || 0}</span>
      </Card>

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
