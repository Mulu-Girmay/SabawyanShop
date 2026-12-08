import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';
import { cartApi } from '../api';
import { ordersApi } from '../../orders/api';
import { Button, Card, FormSkeleton, Input, PageHeader, PriceTag, Select } from '../../../shared/components';

export default function CheckoutPage() {
  const navigate = useNavigate();
  const [cart, setCart] = useState(null);
  const [loading, setLoading] = useState(true);
  const [deliveryType, setDeliveryType] = useState('delivery');
  const [paymentMethod, setPaymentMethod] = useState('telebirr');
  const [address, setAddress] = useState({
    name: '', phone: '', address: '', subCity: '', city: 'Addis Ababa', country: 'Ethiopia', landmark: '',
  });
  const [notes, setNotes] = useState('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    cartApi.getCart().then((res) => setCart(res.data)).catch(() => {}).finally(() => setLoading(false));
  }, []);

  const handleCheckout = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      const res = await ordersApi.createOrder({
        deliveryType,
        deliveryArea: address.subCity || address.city,
        shippingAddress: address,
        paymentMethod,
        notes,
      });
      toast.success(res.message || 'Order created');
      const created = res.orders || [];
      if (created.length === 1) {
        navigate(`/account/orders/${created[0]._id}/payment`);
      } else {
        navigate('/account/orders');
      }
    } catch (err) {
      toast.error(err.message || 'Checkout failed');
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) return <FormSkeleton />;

  return (
    <div>
      <PageHeader
        title="Checkout"
        subtitle="Payments are settled directly with each seller outside the platform."
      />

      <form onSubmit={handleCheckout} className="grid grid-cols-1 gap-6 lg:grid-cols-[1fr_320px]">
        <Card className="space-y-4">
          <Select
            label="Delivery option"
            value={deliveryType}
            onChange={(e) => setDeliveryType(e.target.value)}
            options={[
              { value: 'delivery', label: 'Seller delivery / courier' },
              { value: 'pickup', label: 'Buyer pickup' },
              { value: 'meetup', label: 'Meet-up point' },
            ]}
          />
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <Input label="Recipient name" required value={address.name} onChange={(e) => setAddress({ ...address, name: e.target.value })} />
            <Input label="Phone" required value={address.phone} onChange={(e) => setAddress({ ...address, phone: e.target.value })} />
            <Input label="City" required value={address.city} onChange={(e) => setAddress({ ...address, city: e.target.value })} />
            <Input label="Sub-city / region" value={address.subCity} onChange={(e) => setAddress({ ...address, subCity: e.target.value })} />
            <Input label="Country" required value={address.country} onChange={(e) => setAddress({ ...address, country: e.target.value })} />
            <Input label="Landmark" value={address.landmark} onChange={(e) => setAddress({ ...address, landmark: e.target.value })} />
          </div>
          <Select
            label="Payment method"
            value={paymentMethod}
            onChange={(e) => setPaymentMethod(e.target.value)}
            options={[
              { value: 'telebirr', label: 'Telebirr' },
              { value: 'bank_transfer', label: 'Bank transfer' },
              { value: 'cash', label: 'Cash' },
              { value: 'remittance', label: 'Diaspora remittance' },
              { value: 'other', label: 'Other' },
            ]}
          />
          <div>
            <label htmlFor="chk-notes" className="mb-1.5 block text-xs font-semibold text-[#1C2230]">Order notes</label>
            <textarea
              id="chk-notes"
              rows={3}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              className="w-full rounded-[8px] border border-[#DDD6C5] bg-white p-3 text-sm"
            />
          </div>
        </Card>

        <Card className="h-fit space-y-4">
          <h2 className="font-heading text-lg font-semibold">Order summary</h2>
          <div className="flex justify-between text-sm">
            <span className="text-[#4A4F5B]">Items subtotal</span>
            <PriceTag amount={cart?.summary?.subtotal} />
          </div>
          <p className="text-xs text-[#8A5A12]">
            No online payment gateway is charged here. Next step shows seller payment details and the "I have paid" action.
          </p>
          <Button type="submit" disabled={submitting} className="w-full">
            {submitting ? 'Creating order...' : 'Place order'}
          </Button>
        </Card>
      </form>
    </div>
  );
}
