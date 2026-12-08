import { useEffect, useState } from 'react';
import toast from 'react-hot-toast';
import { accountApi } from '../api';
import { Button, CatalogSkeleton, EmptyState, ListingCard, PageHeader } from '../../../shared/components';

export default function WishlistPage() {
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);

  const load = () => {
    setLoading(true);
    accountApi
      .getWishlist()
      .then((res) => setItems(res.data?.wishlist || []))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    load();
  }, []);

  const handleRemove = async (productId) => {
    await accountApi.removeFromWishlist(productId);
    toast.success('Removed from wishlist');
    load();
  };

  return (
    <div>
      <PageHeader title="Wishlist" subtitle="Saved items and rental availability alerts." />
      {loading ? (
        <CatalogSkeleton />
      ) : items.length === 0 ? (
        <EmptyState title="No saved items yet" />
      ) : (
        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {items.map((w) =>
            w.product ? (
              <div key={w.product._id} className="space-y-2">
                <ListingCard item={w.product} />
                <Button variant="outline" className="w-full text-[#B3433F]" onClick={() => handleRemove(w.product._id)}>
                  Remove {w.notifyWhenAvailable ? '(Alert active)' : ''}
                </Button>
              </div>
            ) : null,
          )}
        </div>
      )}
    </div>
  );
}
