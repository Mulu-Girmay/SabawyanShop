import { useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';
import { catalogApi } from '../api';
import { CatalogSkeleton, EmptyState, ListingCard, PageHeader } from '../../../shared/components';

export default function CollectionPage() {
  const { slug } = useParams();
  const [collection, setCollection] = useState(null);
  const [fallbackListings, setFallbackListings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    setLoading(true);
    setError('');
    catalogApi
      .getCollectionBySlug(slug)
      .then((res) => setCollection(res.data))
      .catch(async () => {
        try {
          const res = await catalogApi.getListings({ culture: slug });
          setFallbackListings(res.data || []);
        } catch (err) {
          setError(err.message || 'Could not load collection');
        }
      })
      .finally(() => setLoading(false));
  }, [slug]);

  const items = collection?.listings || fallbackListings;

  return (
    <div>
      <PageHeader
        title={collection?.title?.en || `Collection: ${slug}`}
        subtitle={collection?.description?.en || 'Curated Ethiopian cultural items'}
      />
      {loading ? (
        <CatalogSkeleton />
      ) : error ? (
        <EmptyState title="Unable to load collection" description={error} />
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
