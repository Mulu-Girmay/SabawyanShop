import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useFormik } from 'formik';
import toast from 'react-hot-toast';
import { cartApi } from '../api';
import { ordersApi } from '../../orders/api';
import {
  Button,
  Card,
  FormErrorBanner,
  CheckoutSkeleton,
  Input,
  PageHeader,
  PriceTag,
  Select,
} from '../../../shared/components';
import { checkoutSchema } from '../../../shared/validation/schemas';
import { applyFormikApiError } from '../../../shared/utils/errorMessages';

export default function CheckoutPage() {
  const navigate = useNavigate();
  const [cart, setCart] = useState(null);
  const [loading, setLoading] = useState(true);
  const [serverFieldErrors, setServerFieldErrors] = useState({});

  useEffect(() => {
    cartApi.getCart().then((res) => setCart(res.data)).catch(() => {}).finally(() => setLoading(false));
  }, []);

  const formik = useFormik({
    initialValues: {
      deliveryType: 'delivery',
      paymentMethod: 'telebirr',
      name: '',
      phone: '',
      city: 'Addis Ababa',
      subCity: '',
      country: 'Ethiopia',
      landmark: '',
      notes: '',
    },
    validationSchema: checkoutSchema,
    onSubmit: async (values, { setSubmitting, setErrors, setStatus }) => {
      setStatus('');
      setServerFieldErrors({});
      try {
        const address = {
          name: values.name,
          phone: values.phone,
          city: values.city,
          subCity: values.subCity,
          country: values.country,
          landmark: values.landmark,
        };
        const res = await ordersApi.createOrder({
          deliveryType: values.deliveryType,
          deliveryArea: values.subCity || values.city,
          shippingAddress: address,
          paymentMethod: values.paymentMethod,
          notes: values.notes,
        });
        toast.success(res.message || 'Order created');
        const created = res.orders || [];
        if (created.length === 1) {
          navigate(`/account/orders/${created[0]._id}/payment`);
        } else {
          navigate('/account/orders');
        }
      } catch (err) {
        const msg = applyFormikApiError(err, { setErrors, setStatus }, 'Checkout failed');
        if (err?.fieldErrors) setServerFieldErrors(err.fieldErrors);
        toast.error(msg);
      } finally {
        setSubmitting(false);
      }
    },
  });

  if (loading) return <CheckoutSkeleton />;

  return (
    <div>
      <PageHeader
        title="Checkout"
        subtitle="Payments are settled directly with each seller outside the platform."
      />

      <FormErrorBanner error={formik.status} fieldErrors={serverFieldErrors} className="mb-4" />

      <form onSubmit={formik.handleSubmit} noValidate className="grid grid-cols-1 gap-6 lg:grid-cols-[1fr_320px]">
        <Card className="space-y-4">
          <Select
            label="Delivery option"
            name="deliveryType"
            value={formik.values.deliveryType}
            onChange={formik.handleChange}
            onBlur={formik.handleBlur}
            error={formik.touched.deliveryType && formik.errors.deliveryType}
            options={[
              { value: 'delivery', label: 'Seller delivery / courier' },
              { value: 'pickup', label: 'Buyer pickup' },
              { value: 'meetup', label: 'Meet-up point' },
            ]}
          />
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <Input
              label="Recipient name"
              name="name"
              value={formik.values.name}
              onChange={formik.handleChange}
              onBlur={formik.handleBlur}
              error={formik.touched.name && formik.errors.name}
            />
            <Input
              label="Phone"
              name="phone"
              type="tel"
              value={formik.values.phone}
              onChange={formik.handleChange}
              onBlur={formik.handleBlur}
              error={formik.touched.phone && formik.errors.phone}
              placeholder="+2519..."
            />
            <Input
              label="City"
              name="city"
              value={formik.values.city}
              onChange={formik.handleChange}
              onBlur={formik.handleBlur}
              error={formik.touched.city && formik.errors.city}
            />
            <Input
              label="Sub-city / region"
              name="subCity"
              value={formik.values.subCity}
              onChange={formik.handleChange}
              onBlur={formik.handleBlur}
              error={formik.touched.subCity && formik.errors.subCity}
            />
            <Input
              label="Country"
              name="country"
              value={formik.values.country}
              onChange={formik.handleChange}
              onBlur={formik.handleBlur}
              error={formik.touched.country && formik.errors.country}
            />
            <Input
              label="Landmark"
              name="landmark"
              value={formik.values.landmark}
              onChange={formik.handleChange}
              onBlur={formik.handleBlur}
              error={formik.touched.landmark && formik.errors.landmark}
            />
          </div>
          <Select
            label="Payment method"
            name="paymentMethod"
            value={formik.values.paymentMethod}
            onChange={formik.handleChange}
            onBlur={formik.handleBlur}
            error={formik.touched.paymentMethod && formik.errors.paymentMethod}
            options={[
              { value: 'telebirr', label: 'Telebirr' },
              { value: 'bank_transfer', label: 'Bank transfer' },
              { value: 'cash', label: 'Cash' },
              { value: 'remittance', label: 'Diaspora remittance' },
              { value: 'other', label: 'Other' },
            ]}
          />
          <Input
            label="Order notes"
            as="textarea"
            name="notes"
            rows={3}
            value={formik.values.notes}
            onChange={formik.handleChange}
            onBlur={formik.handleBlur}
            error={formik.touched.notes && formik.errors.notes}
          />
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
          <Button type="submit" disabled={formik.isSubmitting} className="w-full">
            {formik.isSubmitting ? 'Creating order...' : 'Place order'}
          </Button>
        </Card>
      </form>
    </div>
  );
}
