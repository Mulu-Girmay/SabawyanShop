import { useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';
import { catalogApi } from '../api';
import { ListingCard, PageHeader, EmptyState } from '../../../shared/components';

export default function CollectionPage() {
  const { slug } = useParams();
  const [collection, setCollection] = useState(null);
  const [fallbackListings, setFallbackListings] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    setLoading(true);
    catalogApi
      .getCollectionBySlug(slug)
      .then((res) => setCollection(res.data))
      .catch(async () => {
        const res = await catalogApi.getListings({ culture: slug }).catch(() => ({ data: [] }));
        setFallbackListings(res.data || []);
      })
      .finally(() => setLoading(false));
  }, [slug]);

  const items = collection?.listings || fallbackListings;

  return (
    <div>
      <PageHeader
        title={collection?.title?.en || `Collection: ${slug}`}
        subtitle={collection?.description?.en || 'Curated cultural heritage selection'}
      />
      {loading ? (
        <p className="text-sm text-stone-500">Loading collection...</p>
      ) : items.length === 0 ? (
        <EmptyState title="No items in this collection yet" />
      ) : (
        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {items.map((item) => (
            <ListingCard key={item._id} item={item} />
          ))}
        </div>
      )}
    </div>
  );
}
