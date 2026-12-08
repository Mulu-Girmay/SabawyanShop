import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { catalogApi } from '../api';
import { ListingCard, EmptyState } from '../../../shared/components';

export default function HomePage() {
  const [listings, setListings] = useState([]);
  const [categories, setCategories] = useState([]);
  const [collections, setCollections] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    Promise.all([
      catalogApi.getListings({ limit: 8 }).catch(() => ({ data: [] })),
      catalogApi.getCategories().catch(() => ({ data: [] })),
      catalogApi.getCollections().catch(() => ({ data: [] })),
    ]).then(([lRes, cRes, colRes]) => {
      setListings(lRes.data || []);
      setCategories(cRes.data || []);
      setCollections(colRes.data || []);
      setLoading(false);
    });
  }, []);

  return (
    <div className="space-y-10">
      <section className="rounded-2xl bg-gradient-to-br from-emerald-950 via-emerald-900 to-stone-900 p-8 text-white sm:p-12">
        <p className="text-xs font-semibold uppercase tracking-widest text-amber-300">
          Ethiopian Cultural Marketplace
        </p>
        <h1 className="mt-2 max-w-2xl text-3xl font-bold tracking-tight sm:text-4xl">
          Buy, Rent &amp; Custom-Tailor Authentic Ethiopian Heritage
        </h1>
        <p className="mt-3 max-w-xl text-sm text-emerald-100">
          Habesha kemis, silver crosses, masinko &amp; krar, coffee ceremony sets, and bespoke cultural attire from verified artisans.
        </p>
        <div className="mt-6 flex flex-wrap gap-3">
          <Link to="/shop?mode=sale" className="rounded-xl bg-amber-400 px-5 py-2.5 text-sm font-semibold text-stone-950 hover:bg-amber-300">
            Shop Cultural Items
          </Link>
          <Link to="/shop?mode=rent" className="rounded-xl border border-emerald-400/50 bg-emerald-800/40 px-5 py-2.5 text-sm font-semibold text-white hover:bg-emerald-800">
            Rent for Events
          </Link>
          <Link to="/how-it-works" className="rounded-xl px-4 py-2.5 text-sm text-emerald-100 hover:text-white">
            How It Works →
          </Link>
        </div>
      </section>

      {collections.length > 0 && (
        <section>
          <div className="mb-4 flex items-center justify-between">
            <h2 className="text-xl font-bold">Featured Collections</h2>
            <Link to="/shop" className="text-sm font-medium text-emerald-800">Explore all</Link>
          </div>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {collections.map((col) => (
              <Link
                key={col._id || col.slug}
                to={`/collections/${col.slug}`}
                className="rounded-xl border border-stone-200 bg-white p-5 hover:border-emerald-700"
              >
                <h3 className="font-semibold text-stone-900">{col.title?.en || col.slug}</h3>
                {col.title?.am && <p className="text-xs text-stone-500">{col.title.am}</p>}
                <p className="mt-2 text-sm text-stone-600">{col.description?.en || 'Curated cultural selection'}</p>
              </Link>
            ))}
          </div>
        </section>
      )}

      {categories.length > 0 && (
        <section>
          <h2 className="mb-4 text-xl font-bold">Browse by Category</h2>
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            {categories.map((cat) => (
              <Link
                key={cat._id || cat.slug}
                to={`/shop?categoryId=${cat._id}`}
                className="rounded-xl border border-stone-200 bg-white p-4 hover:border-emerald-700"
              >
                <p className="font-medium text-stone-900">{cat.name?.en}</p>
                {cat.name?.am && <p className="text-xs text-stone-500">{cat.name.am}</p>}
              </Link>
            ))}
          </div>
        </section>
      )}

      <section>
        <div className="mb-4 flex items-center justify-between">
          <h2 className="text-xl font-bold">New Arrivals</h2>
          <Link to="/shop" className="text-sm font-medium text-emerald-800">View catalog →</Link>
        </div>
        {loading ? (
          <p className="text-sm text-stone-500">Loading listings...</p>
        ) : listings.length === 0 ? (
          <EmptyState
            title="No listings published yet"
            description="Check back soon or browse the catalog."
            action={<Link to="/shop" className="rounded-lg bg-emerald-800 px-4 py-2 text-sm text-white">Open Catalog</Link>}
          />
        ) : (
          <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {listings.map((item) => (
              <ListingCard key={item._id} item={item} />
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
