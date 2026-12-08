import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { catalogApi } from '../api';
import { Badge, Card, CatalogSkeleton, EmptyState, ListingCard } from '../../../shared/components';

const DEFAULT_CARDS = [
  { key: 'habesha', title: 'Habesha kemis', badge: 'Buy', tone: 'buy', to: '/shop?search=habesha+kemis' },
  { key: 'netela', title: 'Netela and gabi', badge: 'Rent', tone: 'rent', to: '/shop?mode=rent' },
  { key: 'masinko', title: 'Masinko', badge: 'Buy', tone: 'buy', to: '/shop?search=masinko' },
  { key: 'bridal', title: 'Bridal set', badge: 'Custom', tone: 'custom', to: '/custom/new' },
];

export default function HomePage() {
  const [listings, setListings] = useState([]);
  const [collections, setCollections] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    Promise.all([
      catalogApi.getListings({ limit: 4 }),
      catalogApi.getCollections().catch(() => ({ data: [] })),
    ])
      .then(([lRes, cRes]) => {
        setListings(lRes.data || []);
        setCollections(cRes.data || []);
      })
      .catch((err) => setError(err.message || 'Could not load arrivals'))
      .finally(() => setLoading(false));
  }, []);

  return (
    <div className="space-y-12">
      {/* Hero section matching reference design */}
      <section className="grid grid-cols-1 items-center gap-8 py-4 lg:grid-cols-2">
        <div>
          <h1 className="font-heading text-4xl font-semibold leading-tight tracking-tight text-[#1F2F5C] sm:text-5xl">
            Ethiopian heritage, worn, rented and made for you
          </h1>
          <p className="mt-4 max-w-lg text-base leading-relaxed text-[#4A4F5B]">
            Buy, rent or commission traditional clothing and crafts from verified sellers across Ethiopia.
          </p>
          <div className="mt-6 flex flex-wrap gap-3">
            <Link
              to="/shop"
              className="inline-flex min-h-[44px] items-center rounded-[8px] bg-[#1F2F5C] px-5 text-sm font-semibold text-white hover:bg-[#3B5B92]"
            >
              Browse collection
            </Link>
            <Link
              to="/custom/new"
              className="inline-flex min-h-[44px] items-center rounded-[8px] border border-[#1F2F5C] bg-white px-5 text-sm font-semibold text-[#1F2F5C] hover:bg-[#E3E9F4]"
            >
              Request a custom design
            </Link>
          </div>
        </div>

        <div className="aspect-[16/10] w-full overflow-hidden rounded-[12px] border border-[#DDD6C5] bg-[#E3E9F4]">
          {collections[0]?.bannerImage ? (
            <img
              src={collections[0].bannerImage}
              alt={collections[0].title?.en || 'Featured Ethiopian cultural collection'}
              loading="lazy"
              className="h-full w-full object-cover"
            />
          ) : (
            <div className="flex h-full w-full items-center justify-center p-6 text-center text-sm text-[#3B5B92]">
              [FEATURED COLLECTION IMAGE]
            </div>
          )}
        </div>
      </section>

      {/* Three entry mode cards */}
      <section className="grid grid-cols-1 gap-4 md:grid-cols-3">
        <Link to="/shop?mode=sale" className="block">
          <Card className="h-full transition hover:border-[#1F2F5C]">
            <h2 className="font-heading text-lg font-semibold text-[#1F2F5C]">Buy</h2>
            <p className="mt-1.5 text-sm text-[#4A4F5B]">
              Handmade garments, instruments and household crafts.
            </p>
          </Card>
        </Link>

        <Link to="/shop?mode=rent" className="block">
          <Card className="h-full transition hover:border-[#1F6F78]">
            <h2 className="font-heading text-lg font-semibold text-[#134B52]">Rent</h2>
            <p className="mt-1.5 text-sm text-[#4A4F5B]">
              Wedding wear and holiday outfits for the dates you need.
            </p>
          </Card>
        </Link>

        <Link to="/custom/new" className="block">
          <Card className="h-full transition hover:border-[#8A5A12]">
            <h2 className="font-heading text-lg font-semibold text-[#5E3C08]">Custom order</h2>
            <p className="mt-1.5 text-sm text-[#4A4F5B]">
              Share your design and measurements. The seller handles the rest.
            </p>
          </Card>
        </Link>
      </section>

      {/* New arrivals */}
      <section>
        <div className="mb-4 flex items-center justify-between">
          <h2 className="font-heading text-2xl font-semibold text-[#1F2F5C]">New arrivals</h2>
          <Link to="/shop" className="inline-flex min-h-[44px] items-center text-sm font-medium text-[#1F2F5C] underline">
            View all
          </Link>
        </div>

        {loading ? (
          <CatalogSkeleton />
        ) : error ? (
          <EmptyState
            title="Could not load new arrivals"
            description={error}
          />
        ) : listings.length > 0 ? (
          <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {listings.map((item) => (
              <ListingCard key={item._id} item={item} />
            ))}
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {DEFAULT_CARDS.map((card) => (
              <Link
                key={card.key}
                to={card.to}
                className="overflow-hidden rounded-[12px] border border-[#DDD6C5] bg-white transition hover:border-[#3B5B92]"
              >
                <div className="aspect-[4/3] w-full bg-[#E3E9F4]" />
                <div className="space-y-1.5 p-4">
                  <Badge tone={card.tone}>{card.badge}</Badge>
                  <h3 className="font-heading text-base font-semibold text-[#1C2230]">{card.title}</h3>
                  <p className="text-xs font-medium text-[#4A4F5B]">[ETB PRICE]</p>
                </div>
              </Link>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
