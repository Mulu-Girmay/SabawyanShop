import { useEffect, useState } from 'react';
import { useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { useFormik } from 'formik';
import toast from 'react-hot-toast';
import { catalogApi } from '../../catalog/api';
import { rentalsApi } from '../api';
import {
  Button,
  Calendar,
  Card,
  BookingCalendarSkeleton,
  EmptyState,
  FormErrorBanner,
  Input,
  PageHeader,
  PriceTag,
  Select,
} from '../../../shared/components';
import { bookRentalSchema } from '../../../shared/validation/schemas';
import { applyFormikApiError } from '../../../shared/utils/errorMessages';

export default function BookRentalPage() {
  const { id } = useParams();
  const [params] = useSearchParams();
  const navigate = useNavigate();

  const [listing, setListing] = useState(null);
  const [availability, setAvailability] = useState({ bookedRanges: [], blockedRanges: [] });
  const [loading, setLoading] = useState(true);
  const [serverFieldErrors, setServerFieldErrors] = useState({});

  useEffect(() => {
    setLoading(true);
    Promise.all([
      catalogApi.getListing(id),
      catalogApi.getListingAvailability(id).catch(() => ({ data: { bookedRanges: [], blockedRanges: [] } })),
    ])
      .then(([lRes, aRes]) => {
        setListing(lRes.data);
        setAvailability(aRes.data || { bookedRanges: [], blockedRanges: [] });
      })
      .finally(() => setLoading(false));
  }, [id]);

  const formik = useFormik({
    initialValues: {
      variantId: params.get('variantId') || '',
      startDate: params.get('startDate') || '',
      endDate: params.get('endDate') || '',
      deliveryType: 'pickup',
      deliveryArea: '',
      paymentMethod: 'telebirr',
      recipientName: '',
      recipientPhone: '',
      landmark: '',
    },
    validationSchema: bookRentalSchema,
    onSubmit: async (values, { setSubmitting, setErrors, setStatus }) => {
      setStatus('');
      setServerFieldErrors({});
      try {
        const res = await rentalsApi.createBooking({
          listingId: listing._id,
          variantId: values.variantId || null,
          startDate: values.startDate,
          endDate: values.endDate,
          deliveryType: values.deliveryType,
          deliveryArea: values.deliveryArea,
          deliveryAddress:
            values.deliveryType === 'delivery'
              ? {
                  name: values.recipientName,
                  phone: values.recipientPhone,
                  city: 'Addis Ababa',
                  subCity: values.deliveryArea,
                  landmark: values.landmark,
                }
              : null,
          paymentMethod: values.paymentMethod,
        });
        toast.success(res.message || 'Rental booking created');
        navigate(`/account/rentals/${res.data.booking._id}`);
      } catch (err) {
        const msg = applyFormikApiError(err, { setErrors, setStatus }, 'Could not submit rental booking');
        if (err?.fieldErrors) setServerFieldErrors(err.fieldErrors);
        toast.error(msg);
      } finally {
        setSubmitting(false);
      }
    },
  });

  const handleDateClick = (dayKey) => {
    const { startDate, endDate } = formik.values;
    if (!startDate || (startDate && endDate)) {
      formik.setFieldValue('startDate', dayKey);
      formik.setFieldValue('endDate', '');
    } else if (dayKey < startDate) {
      formik.setFieldValue('startDate', dayKey);
    } else {
      formik.setFieldValue('endDate', dayKey);
    }
  };

  if (loading) return <BookingCalendarSkeleton />;
  if (!listing) return <EmptyState title="Listing not found" />;

  const terms = listing.rentalTerms || {};
  const { startDate, endDate, deliveryType, deliveryArea, variantId } = formik.values;
  const activeVariant = listing.variants?.find((v) => v._id === variantId);
  const dailyRate = activeVariant?.rentalPricePerDay ?? terms.dailyRate ?? 0;

  const days =
    startDate && endDate && new Date(endDate) >= new Date(startDate)
      ? Math.max(1, Math.ceil((new Date(endDate) - new Date(startDate)) / (24 * 3600 * 1000)) + 1)
      : 0;
  const rentalFee = days * dailyRate;
  const cleaningFee = terms.cleaningFee || 0;
  const deposit = terms.deposit || 0;
  const matchedArea = listing.deliveryOptions?.localDelivery?.areas?.find(
    (a) => a.name?.toLowerCase() === deliveryArea.toLowerCase(),
  );
  const deliveryFee = deliveryType === 'delivery' ? matchedArea?.fee || 0 : 0;
  const total = rentalFee + cleaningFee + deliveryFee + deposit;

  return (
    <div>
      <PageHeader
        title={`Book rental: ${listing.title}`}
        subtitle={`Booking mode: ${terms.bookingMode === 'instant' ? 'Instant book' : 'Seller approval required'}`}
      />

      <FormErrorBanner error={formik.status} fieldErrors={serverFieldErrors} className="mb-4" />

      <form onSubmit={formik.handleSubmit} noValidate className="grid grid-cols-1 gap-6 lg:grid-cols-[1.4fr_1fr]">
        <div className="space-y-6">
          <Card className="space-y-4">
            <h2 className="font-heading text-lg font-semibold text-[#1F2F5C]">1. Select dates</h2>
            <Calendar
              bookedRanges={availability.bookedRanges || []}
              blockedRanges={availability.blockedRanges || []}
              selectedStart={startDate}
              selectedEnd={endDate}
              onSelectDate={handleDateClick}
            />
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <Input
                label="Start date"
                name="startDate"
                type="date"
                value={formik.values.startDate}
                onChange={formik.handleChange}
                onBlur={formik.handleBlur}
                error={formik.touched.startDate && formik.errors.startDate}
              />
              <Input
                label="End date"
                name="endDate"
                type="date"
                value={formik.values.endDate}
                onChange={formik.handleChange}
                onBlur={formik.handleBlur}
                error={formik.touched.endDate && formik.errors.endDate}
              />
            </div>
            {listing.variants?.length > 0 && (
              <Select
                label="Size / variant"
                name="variantId"
                value={formik.values.variantId}
                onChange={formik.handleChange}
              >
                <option value="">Default</option>
                {listing.variants.map((v) => (
                  <option key={v._id} value={v._id}>
                    {[v.size, v.color].filter(Boolean).join(' / ')}
                  </option>
                ))}
              </Select>
            )}
          </Card>

          <Card className="space-y-4">
            <h2 className="font-heading text-lg font-semibold text-[#1F2F5C]">2. Pickup or local delivery</h2>
            <Select
              label="Delivery option (local area only)"
              name="deliveryType"
              value={formik.values.deliveryType}
              onChange={formik.handleChange}
              options={[
                { value: 'pickup', label: 'Pickup from seller' },
                { value: 'delivery', label: 'Seller local delivery' },
                { value: 'meetup', label: 'Meet-up point' },
              ]}
            />
            {deliveryType === 'delivery' && (
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <Input
                  label="Delivery area / sub-city"
                  name="deliveryArea"
                  value={formik.values.deliveryArea}
                  onChange={formik.handleChange}
                  onBlur={formik.handleBlur}
                  error={formik.touched.deliveryArea && formik.errors.deliveryArea}
                  placeholder="Bole, Yeka..."
                />
                <Input
                  label="Phone"
                  name="recipientPhone"
                  type="tel"
                  value={formik.values.recipientPhone}
                  onChange={formik.handleChange}
                  onBlur={formik.handleBlur}
                  error={formik.touched.recipientPhone && formik.errors.recipientPhone}
                  placeholder="+2519..."
                />
                <Input
                  label="Recipient name"
                  name="recipientName"
                  value={formik.values.recipientName}
                  onChange={formik.handleChange}
                  onBlur={formik.handleBlur}
                  error={formik.touched.recipientName && formik.errors.recipientName}
                />
                <Input
                  label="Landmark"
                  name="landmark"
                  value={formik.values.landmark}
                  onChange={formik.handleChange}
                />
              </div>
            )}
            <Select
              label="Payment method"
              name="paymentMethod"
              value={formik.values.paymentMethod}
              onChange={formik.handleChange}
              options={[
                { value: 'telebirr', label: 'Telebirr' },
                { value: 'bank_transfer', label: 'Bank transfer' },
                { value: 'cash', label: 'Cash' },
                { value: 'remittance', label: 'Remittance' },
              ]}
            />
          </Card>
        </div>

        <Card className="h-fit space-y-4">
          <h2 className="font-heading text-lg font-semibold text-[#1F2F5C]">Booking summary</h2>
          <div className="space-y-2 text-sm text-[#4A4F5B]">
            <div className="flex justify-between">
              <span>Rental ({days} day{days === 1 ? '' : 's'})</span>
              <PriceTag amount={days > 0 ? rentalFee : null} />
            </div>
            <div className="flex justify-between">
              <span>Cleaning fee</span>
              <PriceTag amount={cleaningFee} />
            </div>
            <div className="flex justify-between">
              <span>Delivery fee</span>
              <PriceTag amount={deliveryFee} />
            </div>
            <div className="flex justify-between">
              <span>Refundable deposit</span>
              <PriceTag amount={deposit} />
            </div>
            <div className="flex justify-between border-t border-[#DDD6C5] pt-3 font-semibold text-[#1C2230]">
              <span>Total</span>
              <PriceTag amount={days > 0 ? total : null} />
            </div>
          </div>
          <p className="text-xs font-medium text-[#8A5A12]">
            Deposit and rental fee are settled directly with the seller and recorded on the booking.
          </p>
          <Button type="submit" disabled={formik.isSubmitting} className="w-full">
            {formik.isSubmitting
              ? 'Submitting...'
              : terms.bookingMode === 'instant'
                ? 'Confirm booking'
                : 'Submit booking request'}
          </Button>
        </Card>
      </form>
    </div>
  );
}
