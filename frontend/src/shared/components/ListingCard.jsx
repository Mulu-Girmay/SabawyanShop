import { Link } from 'react-router-dom';
import PriceTag from './PriceTag';
import StatusBadge from './StatusBadge';

export default function ListingCard({ item }) {
  const id = item._id || item.id;
  const img = item.images?.[0] || 'https://placehold.co/600x450/EDE5D4/1F2F5C?text=SabawyanShop';
  const showSale = ['sale', 'both'].includes(item.mode || 'sale');
  const showRent = ['rent', 'both'].includes(item.mode);

  return (
    <Link
      to={`/listings/${id}`}
      className="group flex flex-col overflow-hidden rounded-[12px] border border-[#DDD6C5] bg-white transition hover:border-[#3B5B92]"
    >
      <div className="relative aspect-[4/3] w-full overflow-hidden bg-[#EDE5D4]">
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
      </div>

      <div className="flex flex-1 flex-col justify-between p-4">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wide text-[#3B5B92]">
            {item.cultures?.[0] || item.category || '[CULTURE]'}
          </p>
          <h3 className="mt-1 line-clamp-1 font-heading text-base font-semibold text-[#1C2230]">
            {item.title}
          </h3>
          {item.titleAm && (
            <p className="mt-0.5 line-clamp-1 text-xs text-[#4A4F5B]">{item.titleAm}</p>
          )}
        </div>

        <div className="mt-3 space-y-1.5 border-t border-[#EDE5D4] pt-3">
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
      </div>
    </Link>
  );
}
