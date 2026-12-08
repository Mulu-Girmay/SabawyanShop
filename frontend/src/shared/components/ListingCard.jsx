import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useDispatch, useSelector } from 'react-redux';
import toast from 'react-hot-toast';
import { cartApi } from '../../features/cart/api';
import { addItem } from '../../features/cart/slice';
import Button from './Button';
import PriceTag from './PriceTag';
import StatusBadge from './StatusBadge';
import { isStaffRestrictedFromBuying } from '../utils/authRedirect';

export default function ListingCard({ item }) {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const { token, user } = useSelector((s) => s.auth);
  const [adding, setAdding] = useState(false);
  const restrictedToStorefront = Boolean(token && isStaffRestrictedFromBuying(user));

  const id = item._id || item.id;
  const img = item.images?.[0] || 'https://placehold.co/600x450/EDE5D4/1F2F5C?text=SabawyanShop';
  const showSale = ['sale', 'both'].includes(item.mode || 'sale');
  const showRent = ['rent', 'both'].includes(item.mode);

  const handleAddToCart = async () => {
    if (!token) {
      toast('Please sign in to add items to your cart');
      return navigate('/login');
    }
    setAdding(true);
    try {
      const variantId = item.variants?.[0]?._id || null;
      await cartApi.addToCart({ productId: id, variantId, quantity: 1 });
      dispatch(addItem({ listingId: id, variantId, quantity: 1 }));
      toast.success('Added to cart');
    } catch (err) {
      toast.error(err.message || 'Could not add to cart');
    } finally {
      setAdding(false);
    }
  };

  return (
    <div className="group flex flex-col overflow-hidden rounded-[12px] border border-[#DDD6C5] bg-white transition hover:border-[#3B5B92]">
      <Link to={`/listings/${id}`} className="relative block aspect-[4/3] w-full overflow-hidden bg-[#EDE5D4]">
        <img
          src={img}
          alt={item.title}
          loading="lazy"
          className="h-full w-full object-cover transition duration-300 group-hover:scale-[1.03]"
        />
        <div className="absolute left-3 top-3 flex flex-wrap gap-1.5">
          <StatusBadge status={item.mode || 'sale'} />
          {item.customDesignEligible && <StatusBadge status="custom" />}
          {item.restricted && (
            <span className="rounded-[8px] bg-[#F3E4C2] px-2.5 py-1 text-xs font-semibold text-[#5E3C08]">
              Heritage
            </span>
          )}
        </div>
      </Link>

      <div className="flex flex-1 flex-col justify-between p-4">
        <Link to={`/listings/${id}`} className="block">
          <p className="text-xs font-semibold uppercase tracking-wide text-[#3B5B92]">
            {item.cultures?.[0] || item.category || '[CULTURE]'}
          </p>
          <h3 className="mt-1 line-clamp-1 font-heading text-base font-semibold text-[#1C2230] group-hover:text-[#1F2F5C]">
            {item.title}
          </h3>
          {item.titleAm && (
            <p className="mt-0.5 line-clamp-1 text-xs text-[#4A4F5B]">{item.titleAm}</p>
          )}
        </Link>

        <div className="mt-3 space-y-2 border-t border-[#EDE5D4] pt-3">
          <div className="space-y-1">
            {showSale && (
              <div className="text-sm">
                <span className="text-xs font-medium text-[#4A4F5B]">Buy: </span>
                <PriceTag amount={item.discountPrice ?? item.price} />
              </div>
            )}
            {showRent && (
              <div className="text-sm">
                <span className="text-xs font-medium text-[#4A4F5B]">Rent: </span>
                <PriceTag amount={item.rentalTerms?.dailyRate} suffix="/day" />
              </div>
            )}
          </div>

          {restrictedToStorefront ? (
            <div className="pt-1">
              <Link
                to={`/listings/${id}`}
                className="inline-flex min-h-[44px] w-full items-center justify-center rounded-[8px] border border-[#DDD6C5] bg-white px-2.5 text-center text-xs font-semibold text-[#1F2F5C] hover:bg-[#EDE5D4]"
              >
                View detail
              </Link>
            </div>
          ) : (
            <div className="grid grid-cols-2 gap-2 pt-1">
              {showSale ? (
                <Button
                  variant="primary"
                  disabled={adding}
                  onClick={handleAddToCart}
                  className="w-full px-2.5 text-xs"
                >
                  {adding ? 'Adding...' : 'Add to cart'}
                </Button>
              ) : (
                <Link
                  to={`/listings/${id}/rent`}
                  className="inline-flex min-h-[44px] w-full items-center justify-center rounded-[8px] border border-[#1F6F78] bg-[#D6ECEE] px-2.5 text-center text-xs font-semibold text-[#134B52] hover:bg-[#c6e4e7]"
                >
                  Book rental
                </Link>
              )}
              <Link
                to={`/listings/${id}`}
                className="inline-flex min-h-[44px] w-full items-center justify-center rounded-[8px] border border-[#DDD6C5] bg-white px-2.5 text-center text-xs font-semibold text-[#1F2F5C] hover:bg-[#EDE5D4]"
              >
                View detail
              </Link>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
