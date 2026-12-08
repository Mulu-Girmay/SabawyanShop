import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { catalogApi } from '../api';
import { useDebounce } from '../../../shared/hooks/useDebounce';
import {
  Button,
  CatalogSkeleton,
  EmptyState,
  Input,
  ListingCard,
  PageHeader,
  Select,
} from '../../../shared/components';

export default function CatalogPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const [listings, setListings] = useState([]);
  const [pagination, setPagination] = useState({ page: 1, pages: 1, total: 0 });
  const [categories, setCategories] = useState([]);
  const [cultures, setCultures] = useState([]);
  const [regions, setRegions] = useState([]);
  const [occasions, setOccasions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [filters, setFilters] = useState({
    search: searchParams.get('search') || '',
    mode: searchParams.get('mode') || '',
    categoryId: searchParams.get('categoryId') || '',
    culture: searchParams.get('culture') || '',
    region: searchParams.get('region') || '',
    occasion: searchParams.get('occasion') || '',
    size: searchParams.get('size') || '',
    minPrice: searchParams.get('minPrice') || '',
    maxPrice: searchParams.get('maxPrice') || '',
    page: Number(searchParams.get('page')) || 1,
  });

  const debouncedSearch = useDebounce(filters.search, 350);

  useEffect(() => {
    Promise.all([
      catalogApi.getCategories({ flat: true }).catch(() => ({ data: [] })),
      catalogApi.getCultures().catch(() => ({ data: [] })),
      catalogApi.getRegions().catch(() => ({ data: [] })),
      catalogApi.getOccasions().catch(() => ({ data: [] })),
    ]).then(([catR, culR, regR, occR]) => {
      setCategories(catR.data || []);
      setCultures(culR.data || []);
      setRegions(regR.data || []);
      setOccasions(occR.data || []);
    });
  }, []);

  useEffect(() => {
    setLoading(true);
    setError('');
    const params = Object.fromEntries(
      Object.entries({ ...filters, search: debouncedSearch }).filter(([, v]) => v !== ''),
    );
    catalogApi
      .getListings(params)
      .then((res) => {
        setListings(res.data || []);
        setPagination(res.pagination || { page: 1, pages: 1, total: (res.data || []).length });
      })
      .catch((err) => {
        setError(err.message || 'Could not load catalog');
        setListings([]);
      })
      .finally(() => setLoading(false));
  }, [
    debouncedSearch,
    filters.mode,
    filters.categoryId,
    filters.culture,
    filters.region,
    filters.occasion,
    filters.size,
    filters.minPrice,
    filters.maxPrice,
    filters.page,
  ]);

  const updateFilter = (key, value) => {
    const next = { ...filters, [key]: value, page: key === 'page' ? value : 1 };
    setFilters(next);
    const clean = Object.fromEntries(
      Object.entries(next).filter(([, v]) => v !== '' && v !== 1),
    );
    setSearchParams(clean, { replace: true });
  };

  const resetFilters = () => {
    const base = {
      search: '', mode: '', categoryId: '', culture: '', region: '',
      occasion: '', size: '', minPrice: '', maxPrice: '', page: 1,
    };
    setFilters(base);
    setSearchParams({}, { replace: true });
  };

  return (
    <div>
      <PageHeader
        title="Cultural Catalog"
        subtitle="Browse by category, culture, region, occasion, buy or rent mode, price, and size."
      />

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-[260px_1fr]">
        {/* Pattern 1: Left filters panel */}
        <aside className="h-fit space-y-4 rounded-[12px] border border-[#DDD6C5] bg-white p-4">
          <div className="flex items-center justify-between">
            <h2 className="font-heading text-base font-semibold text-[#1C2230]">Filters</h2>
            <button
              type="button"
              onClick={resetFilters}
              className="min-h-[44px] px-2 text-xs font-semibold text-[#1F2F5C] underline"
            >
              Reset
            </button>
          </div>

          <Input
            label="Search (EN / አማርኛ)"
            value={filters.search}
            onChange={(e) => updateFilter('search', e.target.value)}
            placeholder="Habesha kemis, ሐበሻ ቀሚስ"
          />

          <Select
            label="Listing mode"
            value={filters.mode}
            onChange={(e) => updateFilter('mode', e.target.value)}
            options={[
              { value: '', label: 'Buy & Rent (All)' },
              { value: 'sale', label: 'Buy only' },
              { value: 'rent', label: 'Rent only' },
            ]}
          />

          <Select
            label="Category"
            value={filters.categoryId}
            onChange={(e) => updateFilter('categoryId', e.target.value)}
          >
            <option value="">All categories</option>
            {categories.map((c) => (
              <option key={c._id} value={c._id}>{c.name?.en}</option>
            ))}
          </Select>

          <Select
            label="Culture"
            value={filters.culture}
            onChange={(e) => updateFilter('culture', e.target.value)}
          >
            <option value="">All cultures</option>
            {cultures.map((c) => (
              <option key={c._id} value={c.name?.en}>{c.name?.en}</option>
            ))}
          </Select>

          <Select
            label="Region"
            value={filters.region}
            onChange={(e) => updateFilter('region', e.target.value)}
          >
            <option value="">All regions</option>
            {regions.map((r) => (
              <option key={r._id} value={r.name?.en}>{r.name?.en}</option>
            ))}
          </Select>

          <Select
            label="Occasion"
            value={filters.occasion}
            onChange={(e) => updateFilter('occasion', e.target.value)}
          >
            <option value="">All occasions</option>
            {occasions.map((o) => (
              <option key={o._id} value={o.name?.en}>{o.name?.en}</option>
            ))}
          </Select>

          <Input
            label="Size"
            value={filters.size}
            onChange={(e) => updateFilter('size', e.target.value)}
            placeholder="S, M, L"
          />

          <div className="grid grid-cols-2 gap-2">
            <Input
              label="Min ETB"
              type="number"
              value={filters.minPrice}
              onChange={(e) => updateFilter('minPrice', e.target.value)}
              placeholder="[ETB]"
            />
            <Input
              label="Max ETB"
              type="number"
              value={filters.maxPrice}
              onChange={(e) => updateFilter('maxPrice', e.target.value)}
              placeholder="[ETB]"
            />
          </div>
        </aside>

        {/* Pattern 1: Card grid + pagination */}
        <section className="space-y-6">
          {loading ? (
            <CatalogSkeleton />
          ) : error ? (
            <EmptyState
              title="Unable to load listings"
              description={error}
              action={<Button onClick={resetFilters}>Retry</Button>}
            />
          ) : listings.length === 0 ? (
            <EmptyState
              title="No matching listings"
              description="Try clearing filters or searching in English or Amharic."
              action={<Button variant="outline" onClick={resetFilters}>Clear filters</Button>}
            />
          ) : (
            <>
              <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 xl:grid-cols-3">
                {listings.map((item) => (
                  <ListingCard key={item._id} item={item} />
                ))}
              </div>

              {pagination.pages > 1 && (
                <div className="flex items-center justify-between border-t border-[#DDD6C5] pt-4 text-sm">
                  <span className="text-[#4A4F5B]">
                    Page {pagination.page} of {pagination.pages} ({pagination.total} items)
                  </span>
                  <div className="flex gap-2">
                    <Button
                      variant="outline"
                      disabled={pagination.page <= 1}
                      onClick={() => updateFilter('page', pagination.page - 1)}
                    >
                      Previous
                    </Button>
                    <Button
                      variant="outline"
                      disabled={pagination.page >= pagination.pages}
                      onClick={() => updateFilter('page', pagination.page + 1)}
                    >
                      Next
                    </Button>
                  </div>
                </div>
              )}
            </>
          )}
        </section>
      </div>
    </div>
  );
}
