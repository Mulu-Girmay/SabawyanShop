import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import toast from 'react-hot-toast';
import { cartApi } from '../api';
import { Button, Card, EmptyState, PageHeader, PriceTag, TableSkeleton } from '../../../shared/components';

export default function CartPage() {
  const [cart, setCart] = useState({ sellerGroups: [], summary: {} });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const load = () => {
    setLoading(true);
    setError('');
    cartApi
      .getCart()
      .then((res) => setCart(res.data || { sellerGroups: [], summary: {} }))
      .catch((err) => setError(err.message || 'Could not load cart'))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    load();
  }, []);

  const updateQty = async (productId, variantId, quantity) => {
    try {
      await cartApi.updateCartItem(productId, { quantity, variantId });
      load();
    } catch (err) {
      toast.error(err.message || 'Could not update quantity');
    }
  };

  const removeItem = async (productId, variantId) => {
    try {
      await cartApi.removeFromCart(productId, variantId);
      toast.success('Removed from cart');
      load();
    } catch (err) {
      toast.error(err.message || 'Could not remove item');
    }
  };

  return (
    <div>
      <PageHeader
        title="Shopping cart"
        subtitle="Items are grouped by seller. Multi-seller checkouts create per-seller sub-orders."
      />

      {loading ? (
        <TableSkeleton rows={3} />
      ) : error ? (
        <EmptyState title="Could not load cart" description={error} action={<Button onClick={load}>Retry</Button>} />
      ) : (cart.sellerGroups || []).length === 0 ? (
        <EmptyState
          title="Your cart is empty"
          description="Only purchase listings can be added to cart."
          action={
            <Link
              to="/shop"
              className="inline-flex min-h-[44px] items-center rounded-[8px] bg-[#1F2F5C] px-5 text-sm font-semibold text-white"
            >
              Browse catalog
            </Link>
          }
        />
      ) : (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-[1fr_320px]">
          <div className="space-y-4">
            {cart.sellerGroups.map((group) => (
              <Card key={group.sellerId}>
                <p className="mb-3 text-xs font-semibold uppercase tracking-wide text-[#3B5B92]">
                  Seller #{group.sellerId.slice(-6)}
                </p>
                <div className="divide-y divide-[#EDE5D4]">
                  {group.items.map((item) => (
                    <div key={item._id} className="flex flex-col gap-3 py-3 sm:flex-row sm:items-center sm:justify-between">
                      <div>
                        <Link
                          to={`/listings/${item.product._id}`}
                          className="font-heading text-base font-semibold text-[#1F2F5C] hover:underline"
                        >
                          {item.product.title}
                        </Link>
                        <div className="mt-1 text-sm">
                          <PriceTag amount={item.unitPrice} />
                        </div>
                      </div>
                      <div className="flex items-center gap-2">
                        <Button
                          variant="outline"
                          className="min-w-[44px] px-3"
                          onClick={() => updateQty(item.product._id, item.variantId, Math.max(1, item.quantity - 1))}
                        >
                          -
                        </Button>
                        <span className="px-2 text-sm font-medium">{item.quantity}</span>
                        <Button
                          variant="outline"
                          className="min-w-[44px] px-3"
                          onClick={() => updateQty(item.product._id, item.variantId, item.quantity + 1)}
                        >
                          +
                        </Button>
                        <Button
                          variant="ghost"
                          className="text-[#B3433F]"
                          onClick={() => removeItem(item.product._id, item.variantId)}
                        >
                          Remove
                        </Button>
                      </div>
                    </div>
                  ))}
                </div>
                <div className="mt-3 border-t border-[#EDE5D4] pt-3 text-right text-sm">
                  Seller subtotal: <PriceTag amount={group.subtotal} />
                </div>
              </Card>
            ))}
          </div>

          <Card className="h-fit space-y-4">
            <h2 className="font-heading text-lg font-semibold">Summary</h2>
            <div className="space-y-2 text-sm text-[#4A4F5B]">
              <div className="flex justify-between">
                <span>Items</span>
                <span>{cart.summary?.itemCount || 0}</span>
              </div>
              <div className="flex justify-between">
                <span>Sellers</span>
                <span>{cart.summary?.sellerCount || 0}</span>
              </div>
              <div className="flex justify-between border-t border-[#EDE5D4] pt-2 text-[#1C2230]">
                <span className="font-semibold">Subtotal</span>
                <PriceTag amount={cart.summary?.subtotal} />
              </div>
            </div>
            <Link
              to="/checkout"
              className="flex min-h-[44px] w-full items-center justify-center rounded-[8px] bg-[#1F2F5C] text-sm font-semibold text-white hover:bg-[#3B5B92]"
            >
              Proceed to checkout
            </Link>
          </Card>
        </div>
      )}
    </div>
  );
}
