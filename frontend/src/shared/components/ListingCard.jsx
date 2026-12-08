import { Link } from 'react-router-dom';
import PriceTag from './PriceTag';
import StatusBadge from './StatusBadge';

export default function ListingCard({ item }) {
  const id = item._id || item.id;
  const img = item.images?.[0] || 'https://placehold.co/600x450/f5f0e6/2f4f38?text=SabawyanShop';
  const showSale = ['sale', 'both'].includes(item.mode || 'sale');
  const showRent = ['rent', 'both'].includes(item.mode);

  return (
    <Link
      to={`/listings/${id}`}
      className="group flex flex-col overflow-hidden rounded-xl border border-stone-200 bg-white transition hover:border-emerald-700/40 hover:shadow-md"
    >
      <div className="relative aspect-[4/3] w-full overflow-hidden bg-stone-100">
        <img
          src={img}
          alt={item.title}
          loading="lazy"
          className="h-full w-full object-cover transition duration-300 group-hover:scale-105"
        />
        <div className="absolute left-2 top-2 flex flex-wrap gap-1">
          <StatusBadge status={item.mode || 'sale'} />
          {item.restricted && (
            <span className="rounded-full bg-amber-900/90 px-2 py-0.5 text-[11px] font-medium text-amber-50">
              Heritage
            </span>
          )}
        </div>
      </div>

      <div className="flex flex-1 flex-col justify-between p-4">
        <div>
          <p className="text-xs font-medium uppercase tracking-wide text-emerald-800">
            {item.cultures?.[0] || item.category || 'Cultural Item'}
          </p>
          <h3 className="mt-1 line-clamp-1 font-semibold text-stone-900">
            {item.title}
          </h3>
          {item.titleAm && (
            <p className="line-clamp-1 text-xs text-stone-500">{item.titleAm}</p>
          )}
        </div>

        <div className="mt-3 space-y-1 border-t border-stone-100 pt-2.5">
          {showSale && (
            <div className="text-sm">
              <span className="text-xs text-stone-500">Buy: </span>
              <PriceTag amount={item.discountPrice || item.price} />
            </div>
          )}
          {showRent && item.rentalTerms?.dailyRate > 0 && (
            <div className="text-sm">
              <span className="text-xs text-stone-500">Rent: </span>
              <PriceTag amount={item.rentalTerms.dailyRate} suffix="/day" />
            </div>
          )}
        </div>
      </div>
    </Link>
  );
}
