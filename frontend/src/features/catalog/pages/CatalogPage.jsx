import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { catalogApi } from '../api';
import { useDebounce } from '../../../shared/hooks/useDebounce';
import {
  Button,
  CatalogSkeleton,
  CollapsibleSection,
  EmptyState,
  Input,
  ListingCard,
  PageHeader,
} from '../../../shared/components';

const MODE_OPTIONS = [
  { value: '', label: 'All (Buy & Rent)' },
  { value: 'sale', label: 'Buy only' },
  { value: 'rent', label: 'Rent only' },
];

const SIZE_OPTIONS = ['', 'S', 'M', 'L', 'XL', 'Standard'];

function FilterOptionList({ options, value, onSelect }) {
  return (
    <div className="max-h-56 space-y-1 overflow-y-auto pr-1">
      {options.map((opt) => {
        const active = value === opt.value;
        return (
          <button
            key={opt.value || '__all__'}
            type="button"
            onClick={() => onSelect(opt.value)}
            className={`flex min-h-[40px] w-full items-center justify-between rounded-[8px] px-2.5 text-left text-xs font-medium transition ${
              active
                ? 'bg-[#1F2F5C] text-white'
                : 'text-[#1C2230] hover:bg-[#EDE5D4]'
            }`}
          >
            <span className="truncate">{opt.label}</span>
            {active && <span aria-hidden="true" className="text-[10px]">Selected</span>}
          </button>
        );
      })}
    </div>
  );
}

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

  const selectedCategoryName = categories.find((c) => c._id === filters.categoryId)?.name?.en || '';

  return (
    <div>
      <PageHeader
        title="Cultural Catalog"
        subtitle="Browse by category, culture, region, occasion, buy or rent mode, price, and size."
      />

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-[270px_1fr]">
        {/* Collapsible & expandable filter accordions */}
        <aside className="h-fit space-y-3 rounded-[12px] border border-[#DDD6C5] bg-white p-4">
          <div className="flex items-center justify-between">
            <h2 className="font-heading text-base font-semibold text-[#1C2230]">Filters</h2>
            <button
              type="button"
              onClick={resetFilters}
              className="min-h-[44px] px-2 text-xs font-semibold text-[#1F2F5C] underline"
            >
              Reset all
            </button>
          </div>

          <Input
            label="Search (EN / አማርኛ)"
            value={filters.search}
            onChange={(e) => updateFilter('search', e.target.value)}
            placeholder="Habesha kemis, ሐበሻ ቀሚስ"
          />

          <CollapsibleSection
            title="Listing mode"
            defaultOpen
            activeLabel={MODE_OPTIONS.find((m) => m.value === filters.mode && m.value !== '')?.label || ''}
          >
            <FilterOptionList
              options={MODE_OPTIONS}
              value={filters.mode}
              onSelect={(v) => updateFilter('mode', v)}
            />
          </CollapsibleSection>

          <CollapsibleSection
            title="Category"
            defaultOpen={Boolean(filters.categoryId)}
            activeLabel={selectedCategoryName}
          >
            <FilterOptionList
              options={[
                { value: '', label: 'All categories' },
                ...categories.map((c) => ({ value: c._id, label: c.name?.en || c.slug })),
              ]}
              value={filters.categoryId}
              onSelect={(v) => updateFilter('categoryId', v)}
            />
          </CollapsibleSection>

          <CollapsibleSection
            title="Culture"
            defaultOpen={Boolean(filters.culture)}
            activeLabel={filters.culture}
          >
            <FilterOptionList
              options={[
                { value: '', label: 'All cultures' },
                ...cultures.map((c) => ({ value: c.name?.en, label: c.name?.en })),
              ]}
              value={filters.culture}
              onSelect={(v) => updateFilter('culture', v)}
            />
          </CollapsibleSection>

          <CollapsibleSection
            title="Region"
            defaultOpen={Boolean(filters.region)}
            activeLabel={filters.region}
          >
            <FilterOptionList
              options={[
                { value: '', label: 'All regions' },
                ...regions.map((r) => ({ value: r.name?.en, label: r.name?.en })),
              ]}
              value={filters.region}
              onSelect={(v) => updateFilter('region', v)}
            />
          </CollapsibleSection>

          <CollapsibleSection
            title="Occasion"
            defaultOpen={Boolean(filters.occasion)}
            activeLabel={filters.occasion}
          >
            <FilterOptionList
              options={[
                { value: '', label: 'All occasions' },
                ...occasions.map((o) => ({ value: o.name?.en, label: o.name?.en })),
              ]}
              value={filters.occasion}
              onSelect={(v) => updateFilter('occasion', v)}
            />
          </CollapsibleSection>

          <CollapsibleSection
            title="Size"
            defaultOpen={Boolean(filters.size)}
            activeLabel={filters.size}
          >
            <div className="space-y-2">
              <div className="flex flex-wrap gap-1.5">
                {SIZE_OPTIONS.map((sz) => {
                  const active = filters.size === sz;
                  return (
                    <button
                      key={sz || 'all-size'}
                      type="button"
                      onClick={() => updateFilter('size', sz)}
                      className={`min-h-[40px] rounded-[8px] border px-3 text-xs font-semibold ${
                        active
                          ? 'border-[#1F2F5C] bg-[#1F2F5C] text-white'
                          : 'border-[#DDD6C5] bg-white text-[#1C2230] hover:bg-[#EDE5D4]'
                      }`}
                    >
                      {sz || 'All'}
                    </button>
                  );
                })}
              </div>
              <Input
                aria-label="Custom size filter"
                value={filters.size}
                onChange={(e) => updateFilter('size', e.target.value)}
                placeholder="Or type exact size..."
              />
            </div>
          </CollapsibleSection>

          <CollapsibleSection
            title="Price range (ETB)"
            defaultOpen={Boolean(filters.minPrice || filters.maxPrice)}
            activeLabel={
              filters.minPrice || filters.maxPrice
                ? `${filters.minPrice || '0'}–${filters.maxPrice || 'Any'}`
                : ''
            }
          >
            <div className="grid grid-cols-2 gap-2">
              <Input
                label="Min ETB"
                type="number"
                value={filters.minPrice}
                onChange={(e) => updateFilter('minPrice', e.target.value)}
                placeholder="0"
              />
              <Input
                label="Max ETB"
                type="number"
                value={filters.maxPrice}
                onChange={(e) => updateFilter('maxPrice', e.target.value)}
                placeholder="Any"
              />
            </div>
          </CollapsibleSection>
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
