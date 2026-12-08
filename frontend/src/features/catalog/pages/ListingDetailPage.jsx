import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { useDispatch, useSelector } from 'react-redux';
import toast from 'react-hot-toast';
import { catalogApi } from '../api';
import { cartApi } from '../../cart/api';
import { addItem } from '../../cart/slice';
import { chatApi } from '../../chat/api';
import { reviewsApi } from '../../reviews/api';
import {
  BackButton,
  Badge,
  Button,
  Card,
  DetailSkeleton,
  EmptyState,
  Input,
  PriceTag,
} from '../../../shared/components';
import {
  getDefaultDashboardPath,
  isStaffRestrictedFromBuying,
} from '../../../shared/utils/authRedirect';

export default function ListingDetailPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const dispatch = useDispatch();
  const { token, user } = useSelector((s) => s.auth);
  const restrictedToStorefront = Boolean(token && isStaffRestrictedFromBuying(user));
  const dashboardPath = getDefaultDashboardPath(user, '/');

  const [item, setItem] = useState(null);
  const [reviews, setReviews] = useState([]);
  const [selectedVariant, setSelectedVariant] = useState(null);
  const [activeImgIdx, setActiveImgIdx] = useState(0);
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    setLoading(true);
    setError('');
    Promise.all([
      catalogApi.getListing(id),
      reviewsApi.getReviewsForTarget('listing', id).catch(() => ({ data: [] })),
    ])
      .then(([itemRes, revRes]) => {
        setItem(itemRes.data);
        if (itemRes.data?.variants?.[0]?._id) {
          setSelectedVariant(itemRes.data.variants[0]._id);
        }
        setReviews(revRes.data || []);
      })
      .catch((err) => setError(err.message || 'Listing not found'))
      .finally(() => setLoading(false));
  }, [id]);

  const handleAddToCart = async () => {
    if (!token) return navigate('/login');
    try {
      await cartApi.addToCart({
        productId: item._id,
        variantId: selectedVariant,
        quantity: 1,
      });
      dispatch(addItem({ listingId: item._id, variantId: selectedVariant, quantity: 1 }));
      toast.success('Added to cart');
    } catch (err) {
      toast.error(err.message || 'Could not add to cart');
    }
  };

  const handleRequestRental = () => {
    const q = new URLSearchParams();
    if (startDate) q.set('startDate', startDate);
    if (endDate) q.set('endDate', endDate);
    if (selectedVariant) q.set('variantId', selectedVariant);
    navigate(`/listings/${item._id}/rent?${q.toString()}`);
  };

  const handleMessageSeller = async () => {
    if (!token) return navigate('/login');
    try {
      const sellerId = item.seller?._id || item.seller;
      const res = await chatApi.createOrGetConversation({
        participantId: sellerId,
        type: 'listing',
        refType: 'Product',
        refId: item._id,
      });
      navigate(`/messages/${res.data._id}`);
    } catch (err) {
      toast.error(err.message || 'Could not open chat');
    }
  };

  if (loading) return <DetailSkeleton />;
  if (error || !item) return <EmptyState title="Listing unavailable" description={error} />;

  const canBuy = ['sale', 'both'].includes(item.mode || 'sale');
  const canRent = ['rent', 'both'].includes(item.mode);
  const sellerId = item.seller?._id || item.seller;
  const sellerName = item.seller?.sellerProfile?.shopName || item.seller?.fullName || '[SELLER NAME]';
  const activeVariant = item.variants?.find((v) => v._id === selectedVariant) || null;
  const activeBuyPrice =
    activeVariant?.salePrice !== undefined ? activeVariant.salePrice : (item.discountPrice ?? item.price);
  const activeRentRate =
    activeVariant?.rentalPricePerDay !== undefined
      ? activeVariant.rentalPricePerDay
      : item.rentalTerms?.dailyRate;

  return (
    <div className="space-y-8">
      {/* Breadcrumb + Back */}
      <div className="flex flex-wrap items-center gap-3">
        <BackButton fallbackTo="/shop" />
        <nav aria-label="Breadcrumb" className="flex flex-wrap items-center gap-2 text-xs text-[#4A4F5B]">
          <Link to="/shop" className="hover:text-[#1F2F5C]">Shop</Link>
          <span>/</span>
          <span>{item.category || 'Cultural item'}</span>
          <span>/</span>
          <span className="text-[#1C2230]">{item.title}</span>
        </nav>
      </div>

      {/* Main 2-column layout matching reference screenshot */}
      <div className="grid grid-cols-1 gap-8 lg:grid-cols-2">
        <div className="space-y-3">
          <div className="aspect-[4/3] overflow-hidden rounded-[12px] border border-[#DDD6C5] bg-[#E3E9F4]">
            {item.images?.[activeImgIdx] || item.images?.[0] ? (
              <img
                src={item.images?.[activeImgIdx] || item.images?.[0]}
                alt={item.title}
                loading="lazy"
                className="h-full w-full object-cover"
              />
            ) : (
              <div className="flex h-full items-center justify-center text-sm text-[#3B5B92]">
                [LISTING IMAGE]
              </div>
            )}
          </div>
          <div className="grid grid-cols-4 gap-2">
            {[0, 1, 2, 3].map((idx) => {
              const imgSrc = item.images?.[idx];
              const isSelected = activeImgIdx === idx;
              return (
                <button
                  key={idx}
                  type="button"
                  disabled={!imgSrc}
                  onClick={() => imgSrc && setActiveImgIdx(idx)}
                  aria-label={`View image ${idx + 1}`}
                  className={`aspect-square overflow-hidden rounded-[8px] border bg-[#EDE5D4] ${isSelected && imgSrc ? 'border-[#1F2F5C] ring-2 ring-[#1F2F5C]/30' : 'border-[#DDD6C5]'
                    }`}
                >
                  {imgSrc && (
                    <img
                      src={imgSrc}
                      alt={`${item.title} preview ${idx + 1}`}
                      loading="lazy"
                      className="h-full w-full object-cover"
                    />
                  )}
                </button>
              );
            })}
          </div>
        </div>

        <div className="space-y-5">
          <div className="flex flex-wrap gap-2">
            {canBuy && <Badge tone="buy">Buy</Badge>}
            {canRent && <Badge tone="rent">Rent</Badge>}
            {item.customDesignEligible && <Badge tone="custom">Custom version</Badge>}
            {item.restricted && <Badge tone="warning">Heritage item</Badge>}
          </div>

          <div>
            <h1 className="font-heading text-3xl font-semibold text-[#1F2F5C]">{item.title}</h1>
            {item.titleAm && <p className="mt-1 text-sm text-[#4A4F5B]">{item.titleAm}</p>}
            <p className="mt-1 text-sm text-[#4A4F5B]">
              Sold by{' '}
              <Link to={`/sellers/${sellerId}`} className="font-medium text-[#1F2F5C] underline">
                {sellerName}
              </Link>
              {item.seller?.sellerProfile?.verifiedBadge ? ', verified seller' : ''}
            </p>
          </div>

          {/* 3-column Price / Rent / Deposit card */}
          <Card className="grid grid-cols-1 gap-4 p-4 sm:grid-cols-3">
            <div>
              <p className="text-xs text-[#4A4F5B]">Buy</p>
              <div className="mt-0.5 text-base">
                <PriceTag amount={canBuy ? activeBuyPrice : null} />
              </div>
            </div>
            <div>
              <p className="text-xs text-[#4A4F5B]">Rent per day</p>
              <div className="mt-0.5 text-base">
                <PriceTag amount={canRent ? activeRentRate : null} />
              </div>
            </div>
            <div>
              <p className="text-xs text-[#4A4F5B]">Deposit</p>
              <div className="mt-0.5 text-base">
                <PriceTag amount={canRent ? item.rentalTerms?.deposit : null} />
              </div>
            </div>
          </Card>

          {/* Variant / Size & Color selector */}
          <div>
            <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
              <p className="text-xs font-semibold text-[#1C2230]">
                {item.variants?.length > 0 ? 'Variant (Size / Color)' : 'Size'}
              </p>
              {activeVariant && (
                <span className="text-xs text-[#4A4F5B]">
                  {activeVariant.sku ? `SKU ${activeVariant.sku} · ` : ''}
                  {activeVariant.stock ?? 0} in stock
                </span>
              )}
            </div>
            <div className="flex flex-wrap gap-2">
              {(item.variants?.length > 0 ? item.variants : [{ _id: 'S', size: 'S' }, { _id: 'M', size: 'M' }, { _id: 'L', size: 'L' }]).map((v) => {
                const active = selectedVariant === v._id;
                const label =
                  v.size && v.color ? `${v.size} — ${v.color}` : v.size || v.color || 'Standard';
                return (
                  <button
                    key={v._id}
                    type="button"
                    onClick={() => setSelectedVariant(v._id)}
                    className={`min-h-[44px] min-w-[44px] rounded-[8px] border px-3.5 text-left text-xs font-semibold sm:text-sm ${active
                        ? 'border-[#1F2F5C] bg-[#1F2F5C] text-white'
                        : 'border-[#DDD6C5] bg-white text-[#1C2230] hover:bg-[#EDE5D4]'
                      }`}
                  >
                    {label}
                  </button>
                );
              })}
            </div>
            {activeVariant?.measurements && (
              <p className="mt-2 text-xs text-[#4A4F5B]">
                Measurements ({activeVariant.measurements.unit || 'cm'}):{' '}
                {[
                  activeVariant.measurements.chest && `Chest ${activeVariant.measurements.chest}`,
                  activeVariant.measurements.waist && `Waist ${activeVariant.measurements.waist}`,
                  activeVariant.measurements.hips && `Hips ${activeVariant.measurements.hips}`,
                  activeVariant.measurements.length && `Length ${activeVariant.measurements.length}`,
                ]
                  .filter(Boolean)
                  .join(' · ')}
              </p>
            )}
          </div>

          {/* Rental dates */}
          {canRent && (
            <div>
              <p className="mb-2 text-xs font-semibold text-[#1C2230]">Rental dates</p>
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <Input
                  label="Start date"
                  type="date"
                  value={startDate}
                  onChange={(e) => setStartDate(e.target.value)}
                />
                <Input
                  label="End date"
                  type="date"
                  value={endDate}
                  onChange={(e) => setEndDate(e.target.value)}
                />
              </div>
            </div>
          )}

          {/* Primary side-by-side action buttons */}
          {restrictedToStorefront ? (
            <Card className="border-[#DDD6C5] bg-[#F6F1E7] space-y-3 p-4">
              <p className="text-xs font-medium text-[#4A4F5B]">
                You are browsing the public storefront. Purchasing, renting, and custom requests require a separate buyer account.
              </p>
              <Link
                to={dashboardPath}
                className="inline-flex min-h-[44px] w-full items-center justify-center rounded-[8px] bg-[#1F2F5C] px-4 text-sm font-semibold text-white hover:bg-[#3B5B92]"
              >
                Return to Dashboard
              </Link>
            </Card>
          ) : (
            <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
              {canBuy && (
                <Button variant="primary" className="w-full" onClick={handleAddToCart}>
                  Add to cart
                </Button>
              )}
              {canRent && (
                <Button variant="teal" className="w-full" onClick={handleRequestRental}>
                  Request rental
                </Button>
              )}
              <Link
                to={`/custom/new?sellerId=${sellerId}&listingId=${item._id}`}
                className="inline-flex min-h-[44px] w-full items-center justify-center rounded-[8px] border border-[#1F2F5C] bg-white px-4 text-sm font-semibold text-[#1F2F5C] hover:bg-[#E3E9F4]"
              >
                Request custom version
              </Link>
              <Button variant="outline" className="w-full" onClick={handleMessageSeller}>
                Message seller
              </Button>
            </div>
          )}
        </div>
      </div>

      {/* Cultural Story Card */}
      <Card>
        <h2 className="font-heading text-lg font-semibold text-[#1F2F5C]">
          The story behind this piece
        </h2>
        <p className="mt-2 text-sm text-[#4A4F5B]">
          {item.story || item.description || "[SELLER'S CULTURAL STORY: origin, culture, fabric, occasion]"}
        </p>
      </Card>

      {/* Reviews */}
      <Card>
        <h2 className="font-heading text-lg font-semibold text-[#1F2F5C]">
          Verified reviews ({reviews.length})
        </h2>
        {reviews.length === 0 ? (
          <p className="mt-2 text-sm text-[#4A4F5B]">No verified reviews yet.</p>
        ) : (
          <div className="mt-3 divide-y divide-[#EDE5D4]">
            {reviews.map((r) => (
              <div key={r._id} className="py-3 text-sm">
                <div className="flex justify-between">
                  <span className="font-semibold text-[#1C2230]">{r.author?.fullName || '[BUYER]'}</span>
                  <span className="font-semibold text-[#8A5A12]">{r.ratings?.overall} / 5</span>
                </div>
                <p className="mt-1 text-[#4A4F5B]">{r.text}</p>
              </div>
            ))}
          </div>
        )}
      </Card>
    </div>
  );
}
