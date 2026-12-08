import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { catalogApi } from '../api';
import { ListingCard, PageHeader, EmptyState } from '../../../shared/components';

export default function CatalogPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const [listings, setListings] = useState([]);
  const [categories, setCategories] = useState([]);
  const [cultures, setCultures] = useState([]);
  const [occasions, setOccasions] = useState([]);
  const [loading, setLoading] = useState(true);

  const [filters, setFilters] = useState({
    search: searchParams.get('search') || '',
    mode: searchParams.get('mode') || '',
    categoryId: searchParams.get('categoryId') || '',
    culture: searchParams.get('culture') || '',
    occasion: searchParams.get('occasion') || '',
    condition: searchParams.get('condition') || '',
    size: searchParams.get('size') || '',
    minPrice: searchParams.get('minPrice') || '',
    maxPrice: searchParams.get('maxPrice') || '',
    startDate: searchParams.get('startDate') || '',
    endDate: searchParams.get('endDate') || '',
  });

  useEffect(() => {
    Promise.all([
      catalogApi.getCategories({ flat: true }).catch(() => ({ data: [] })),
      catalogApi.getCultures().catch(() => ({ data: [] })),
      catalogApi.getOccasions().catch(() => ({ data: [] })),
    ]).then(([catR, culR, occR]) => {
      setCategories(catR.data || []);
      setCultures(culR.data || []);
      setOccasions(occR.data || []);
    });
  }, []);

  useEffect(() => {
    setLoading(true);
    const params = Object.fromEntries(
      Object.entries(filters).filter(([, v]) => v !== ''),
    );
    catalogApi
      .getListings(params)
      .then((res) => setListings(res.data || []))
      .catch(() => setListings([]))
      .finally(() => setLoading(false));
  }, [filters]);

  const updateFilter = (key, value) => {
    const next = { ...filters, [key]: value };
    setFilters(next);
    const clean = Object.fromEntries(Object.entries(next).filter(([, v]) => v !== ''));
    setSearchParams(clean, { replace: true });
  };

  return (
    <div>
      <PageHeader
        title="Cultural Catalog"
        subtitle="Filter by category, culture, occasion, buy or rent mode, price, size, and rental dates."
      />

      <div className="mb-6 grid grid-cols-1 gap-3 rounded-xl border border-stone-200 bg-white p-4 sm:grid-cols-2 lg:grid-cols-4">
        <input
          type="text"
          value={filters.search}
          onChange={(e) => updateFilter('search', e.target.value)}
          placeholder="Search (e.g. Habesha kemis, ሐበሻ ቀሚስ)"
          className="rounded-lg border border-stone-300 px-3 py-2 text-sm"
        />
        <select
          value={filters.mode}
          onChange={(e) => updateFilter('mode', e.target.value)}
          className="rounded-lg border border-stone-300 px-3 py-2 text-sm"
        >
          <option value="">Buy &amp; Rent (All)</option>
          <option value="sale">For Sale</option>
          <option value="rent">For Rent</option>
        </select>
        <select
          value={filters.categoryId}
          onChange={(e) => updateFilter('categoryId', e.target.value)}
          className="rounded-lg border border-stone-300 px-3 py-2 text-sm"
        >
          <option value="">All Categories</option>
          {categories.map((c) => (
            <option key={c._id} value={c._id}>{c.name?.en}</option>
          ))}
        </select>
        <select
          value={filters.culture}
          onChange={(e) => updateFilter('culture', e.target.value)}
          className="rounded-lg border border-stone-300 px-3 py-2 text-sm"
        >
          <option value="">All Cultures</option>
          {cultures.map((c) => (
            <option key={c._id} value={c.name?.en}>{c.name?.en}</option>
          ))}
        </select>
        <select
          value={filters.occasion}
          onChange={(e) => updateFilter('occasion', e.target.value)}
          className="rounded-lg border border-stone-300 px-3 py-2 text-sm"
        >
          <option value="">All Occasions</option>
          {occasions.map((o) => (
            <option key={o._id} value={o.name?.en}>{o.name?.en}</option>
          ))}
        </select>
        <select
          value={filters.condition}
          onChange={(e) => updateFilter('condition', e.target.value)}
          className="rounded-lg border border-stone-300 px-3 py-2 text-sm"
        >
          <option value="">Any Condition</option>
          <option value="new">New</option>
          <option value="like_new">Like New</option>
          <option value="good">Good</option>
          <option value="fair">Fair</option>
        </select>
        <input
          type="text"
          value={filters.size}
          onChange={(e) => updateFilter('size', e.target.value)}
          placeholder="Size (S, M, L...)"
          className="rounded-lg border border-stone-300 px-3 py-2 text-sm"
        />
        <div className="flex gap-2">
          <input
            type="date"
            aria-label="Rental start date"
            value={filters.startDate}
            onChange={(e) => updateFilter('startDate', e.target.value)}
            className="w-1/2 rounded-lg border border-stone-300 px-2 py-2 text-xs"
          />
          <input
            type="date"
            aria-label="Rental end date"
            value={filters.endDate}
            onChange={(e) => updateFilter('endDate', e.target.value)}
            className="w-1/2 rounded-lg border border-stone-300 px-2 py-2 text-xs"
          />
        </div>
      </div>

      {loading ? (
        <p className="text-sm text-stone-500">Searching cultural catalog...</p>
      ) : listings.length === 0 ? (
        <EmptyState title="No matching listings" description="Try clearing some filters or searching another term." />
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
