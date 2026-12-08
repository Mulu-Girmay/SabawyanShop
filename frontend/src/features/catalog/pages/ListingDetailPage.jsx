import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { useSelector } from 'react-redux';
import toast from 'react-hot-toast';
import { catalogApi } from '../api';
import { cartApi } from '../../cart/api';
import { accountApi } from '../../account/api';
import { chatApi } from '../../chat/api';
import { reviewsApi } from '../../reviews/api';
import { PriceTag, StatusBadge } from '../../../shared/components';

export default function ListingDetailPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const token = useSelector((s) => s.auth.token);

  const [item, setItem] = useState(null);
  const [availability, setAvailability] = useState(null);
  const [reviews, setReviews] = useState([]);
  const [selectedVariant, setSelectedVariant] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    setLoading(true);
    Promise.all([
      catalogApi.getListing(id),
      catalogApi.getListingAvailability(id).catch(() => ({ data: null })),
      reviewsApi.getReviewsForTarget('listing', id).catch(() => ({ data: [] })),
    ])
      .then(([itemRes, availRes, revRes]) => {
        setItem(itemRes.data);
        setAvailability(availRes.data);
        setReviews(revRes.data || []);
      })
      .catch((err) => toast.error(err.message || 'Listing not found'))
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
      toast.success('Added to cart');
    } catch (err) {
      toast.error(err.message || 'Could not add to cart');
    }
  };

  const handleWishlist = async (notifyWhenAvailable = false) => {
    if (!token) return navigate('/login');
    try {
      await accountApi.addToWishlist(item._id, notifyWhenAvailable);
      toast.success(notifyWhenAvailable ? 'Saved with availability alert' : 'Added to wishlist');
    } catch (err) {
      toast.error(err.message || 'Failed');
    }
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

  if (loading) return <p className="text-sm text-stone-500">Loading listing...</p>;
  if (!item) return <p className="text-sm text-rose-700">Listing not found.</p>;

  const canBuy = ['sale', 'both'].includes(item.mode || 'sale');
  const canRent = ['rent', 'both'].includes(item.mode);
  const sellerId = item.seller?._id || item.seller;

  return (
    <div className="space-y-8">
      <div className="grid grid-cols-1 gap-8 lg:grid-cols-2">
        <div className="space-y-3">
          <div className="aspect-[4/3] overflow-hidden rounded-2xl border border-stone-200 bg-white">
            <img
              src={item.images?.[0] || 'https://placehold.co/800x600?text=SabawyanShop'}
              alt={item.title}
              loading="lazy"
              className="h-full w-full object-cover"
            />
          </div>
          {item.images?.length > 1 && (
            <div className="grid grid-cols-4 gap-2">
              {item.images.slice(1, 5).map((img, idx) => (
                <img
                  key={idx}
                  src={img}
                  alt={`${item.title} ${idx + 2}`}
                  loading="lazy"
                  className="aspect-square rounded-lg border border-stone-200 object-cover"
                />
              ))}
            </div>
          )}
        </div>

        <div className="space-y-5">
          <div className="flex flex-wrap items-center gap-2">
            <StatusBadge status={item.mode || 'sale'} />
            <StatusBadge status={item.condition || 'new'} />
            {item.restricted && (
              <span className="rounded-full bg-amber-100 px-2.5 py-0.5 text-xs font-medium text-amber-900">
                Heritage / Restricted Item
              </span>
            )}
          </div>

          <div>
            <h1 className="text-2xl font-bold text-stone-900">{item.title}</h1>
            {item.titleAm && <p className="text-base text-stone-600">{item.titleAm}</p>}
            <p className="mt-1 text-sm text-stone-500">
              Sold by{' '}
              <Link to={`/sellers/${sellerId}`} className="font-medium text-emerald-800 underline">
                {item.seller?.sellerProfile?.shopName || item.seller?.fullName || 'Verified Seller'}
              </Link>
            </p>
          </div>

          <div className="space-y-2 rounded-xl border border-stone-200 bg-white p-4">
            {canBuy && (
              <div>
                <span className="text-xs uppercase text-stone-500">Purchase Price: </span>
                <PriceTag amount={item.discountPrice || item.price} className="text-lg" />
              </div>
            )}
            {canRent && item.rentalTerms && (
              <div className="space-y-1 text-sm">
                <div>
                  <span className="text-xs uppercase text-stone-500">Rental Rate: </span>
                  <PriceTag amount={item.rentalTerms.dailyRate} suffix="/day" />
                </div>
                <p className="text-xs text-stone-600">
                  Refundable deposit: <PriceTag amount={item.rentalTerms.deposit} /> • Buffer: {item.rentalTerms.bufferDays || 0} day(s)
                </p>
              </div>
            )}
          </div>

          {item.variants?.length > 0 && (
            <div>
              <label className="block text-xs font-semibold uppercase text-stone-600">
                Select Size / Variant
              </label>
              <div className="mt-2 flex flex-wrap gap-2">
                {item.variants.map((v) => (
                  <button
                    key={v._id}
                    type="button"
                    onClick={() => setSelectedVariant(v._id)}
                    className={`rounded-lg border px-3 py-1.5 text-sm ${
                      selectedVariant === v._id
                        ? 'border-emerald-800 bg-emerald-50 font-semibold text-emerald-900'
                        : 'border-stone-300 bg-white'
                    }`}
                  >
                    {[v.size, v.color].filter(Boolean).join(' / ') || 'Default'} ({v.stock} left)
                  </button>
                ))}
              </div>
            </div>
          )}

          <div className="flex flex-wrap gap-3">
            {canBuy && (
              <button
                type="button"
                onClick={handleAddToCart}
                className="rounded-xl bg-emerald-800 px-5 py-2.5 text-sm font-semibold text-white hover:bg-emerald-900"
              >
                Add to Cart
              </button>
            )}
            {canRent && (
              <Link
                to={`/listings/${item._id}/rent`}
                className="rounded-xl bg-amber-500 px-5 py-2.5 text-sm font-semibold text-stone-950 hover:bg-amber-400"
              >
                Book Rental
              </Link>
            )}
            <Link
              to={`/custom/new?sellerId=${sellerId}&listingId=${item._id}`}
              className="rounded-xl border border-stone-300 bg-white px-4 py-2.5 text-sm font-medium text-stone-800 hover:bg-stone-100"
            >
              Request Custom Design
            </Link>
            <button
              type="button"
              onClick={handleMessageSeller}
              className="rounded-xl border border-stone-300 bg-white px-4 py-2.5 text-sm font-medium text-stone-800 hover:bg-stone-100"
            >
              Message Seller
            </button>
            <button
              type="button"
              onClick={() => handleWishlist(canRent)}
              className="rounded-xl border border-stone-300 bg-white px-4 py-2.5 text-sm font-medium text-stone-800 hover:bg-stone-100"
            >
              {canRent ? 'Save & Notify' : 'Save to Wishlist'}
            </button>
          </div>

          <div className="space-y-3 rounded-xl border border-stone-200 bg-white p-4 text-sm text-stone-700">
            <h2 className="font-semibold text-stone-900">Description &amp; Cultural Story</h2>
            <p>{item.description}</p>
            {item.story && <p className="border-t border-stone-100 pt-2 text-stone-600">{item.story}</p>}
            <div className="grid grid-cols-2 gap-2 border-t border-stone-100 pt-3 text-xs">
              <p><span className="font-medium">Origin:</span> {(item.cultures || []).join(', ') || 'Ethiopia'}</p>
              <p><span className="font-medium">Material:</span> {item.material || 'Traditional weave'}</p>
              <p><span className="font-medium">Craft:</span> {item.handmade ? 'Handmade' : 'Machine-made'}</p>
              <p><span className="font-medium">Payments:</span> {(item.acceptedPaymentMethods || []).join(', ')}</p>
            </div>
          </div>

          {canRent && availability && (
            <div className="rounded-xl border border-stone-200 bg-white p-4 text-sm">
              <h3 className="font-semibold text-stone-900">Rental Calendar Blocks</h3>
              {availability.bookedRanges?.length === 0 && availability.blockedRanges?.length === 0 ? (
                <p className="mt-1 text-xs text-emerald-700">Currently open on all upcoming dates.</p>
              ) : (
                <ul className="mt-2 space-y-1 text-xs text-stone-600">
                  {[...(availability.bookedRanges || []), ...(availability.blockedRanges || [])].map((b, i) => (
                    <li key={i}>
                      Unavailable: {new Date(b.startDate).toLocaleDateString()} – {new Date(b.endDate).toLocaleDateString()}
                    </li>
                  ))}
                </ul>
              )}
            </div>
          )}
        </div>
      </div>

      <section className="rounded-xl border border-stone-200 bg-white p-5">
        <h2 className="text-lg font-bold text-stone-900">Verified Reviews ({reviews.length})</h2>
        {reviews.length === 0 ? (
          <p className="mt-2 text-sm text-stone-500">No verified reviews yet.</p>
        ) : (
          <div className="mt-4 space-y-4">
            {reviews.map((r) => (
              <div key={r._id} className="border-t border-stone-100 pt-3 text-sm">
                <div className="flex items-center justify-between">
                  <span className="font-medium">{r.author?.fullName || 'Verified Buyer'}</span>
                  <span className="text-amber-600 font-semibold">{r.ratings?.overall} / 5</span>
                </div>
                <p className="mt-1 text-stone-700">{r.text}</p>
                {r.sellerReply?.text && (
                  <p className="mt-2 rounded bg-stone-50 p-2 text-xs text-stone-600">
                    <strong>Seller reply:</strong> {r.sellerReply.text}
                  </p>
                )}
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
