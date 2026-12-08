import { useEffect, useState } from 'react';
import { useNavigate, useParams, useSearchParams } from 'react-router-dom';
import toast from 'react-hot-toast';
import { catalogApi } from '../../catalog/api';
import { rentalsApi } from '../api';
import {
  Button,
  Calendar,
  Card,
  DetailSkeleton,
  EmptyState,
  Input,
  PageHeader,
  PriceTag,
  Select,
} from '../../../shared/components';

export default function BookRentalPage() {
  const { id } = useParams();
  const [params] = useSearchParams();
  const navigate = useNavigate();

  const [listing, setListing] = useState(null);
  const [availability, setAvailability] = useState({ bookedRanges: [], blockedRanges: [] });
  const [variantId, setVariantId] = useState(params.get('variantId') || '');
  const [startDate, setStartDate] = useState(params.get('startDate') || '');
  const [endDate, setEndDate] = useState(params.get('endDate') || '');
  const [deliveryType, setDeliveryType] = useState('pickup');
  const [deliveryArea, setDeliveryArea] = useState('');
  const [paymentMethod, setPaymentMethod] = useState('telebirr');
  const [address, setAddress] = useState({ name: '', phone: '', address: '', subCity: '', city: 'Addis Ababa', landmark: '' });
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);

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

  const handleDateClick = (dayKey) => {
    if (!startDate || (startDate && endDate)) {
      setStartDate(dayKey);
      setEndDate('');
    } else if (dayKey < startDate) {
      setStartDate(dayKey);
    } else {
      setEndDate(dayKey);
    }
  };

  if (loading) return <DetailSkeleton />;
  if (!listing) return <EmptyState title="Listing not found" />;

  const terms = listing.rentalTerms || {};
  const days =
    startDate && endDate
      ? Math.max(1, Math.ceil((new Date(endDate) - new Date(startDate)) / (24 * 3600 * 1000)) + 1)
      : 0;
  const rentalFee = days * (terms.dailyRate || 0);
  const cleaningFee = terms.cleaningFee || 0;
  const deposit = terms.deposit || 0;
  const matchedArea = listing.deliveryOptions?.localDelivery?.areas?.find(
    (a) => a.name?.toLowerCase() === deliveryArea.toLowerCase(),
  );
  const deliveryFee = deliveryType === 'delivery' ? matchedArea?.fee || 0 : 0;
  const total = rentalFee + cleaningFee + deliveryFee + deposit;

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!startDate || !endDate) {
      return toast.error('Select start and end rental dates');
    }
    setSubmitting(true);
    try {
      const res = await rentalsApi.createBooking({
        listingId: listing._id,
        variantId: variantId || null,
        startDate,
        endDate,
        deliveryType,
        deliveryArea,
        deliveryAddress: deliveryType === 'delivery' ? address : null,
        paymentMethod,
      });
      toast.success(res.message || 'Rental booking created');
      navigate(`/account/rentals/${res.data.booking._id}`);
    } catch (err) {
      toast.error(err.message || 'Could not submit rental booking');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div>
      <PageHeader
        title={`Book rental: ${listing.title}`}
        subtitle={`Booking mode: ${terms.bookingMode === 'instant' ? 'Instant book' : 'Seller approval required'}`}
      />

      <form onSubmit={handleSubmit} className="grid grid-cols-1 gap-6 lg:grid-cols-[1.4fr_1fr]">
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
              <Input label="Start date" type="date" required value={startDate} onChange={(e) => setStartDate(e.target.value)} />
              <Input label="End date" type="date" required value={endDate} onChange={(e) => setEndDate(e.target.value)} />
            </div>
            {listing.variants?.length > 0 && (
              <Select
                label="Size / variant"
                value={variantId}
                onChange={(e) => setVariantId(e.target.value)}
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
              value={deliveryType}
              onChange={(e) => setDeliveryType(e.target.value)}
              options={[
                { value: 'pickup', label: 'Pickup from seller' },
                { value: 'delivery', label: 'Seller local delivery' },
                { value: 'meetup', label: 'Meet-up point' },
              ]}
            />
            {deliveryType === 'delivery' && (
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <Input label="Delivery area / sub-city" value={deliveryArea} onChange={(e) => setDeliveryArea(e.target.value)} placeholder="Bole, Yeka..." />
                <Input label="Phone" required value={address.phone} onChange={(e) => setAddress({ ...address, phone: e.target.value })} />
                <Input label="Recipient name" required value={address.name} onChange={(e) => setAddress({ ...address, name: e.target.value })} />
                <Input label="Landmark" value={address.landmark} onChange={(e) => setAddress({ ...address, landmark: e.target.value })} />
              </div>
            )}
            <Select
              label="Payment method"
              value={paymentMethod}
              onChange={(e) => setPaymentMethod(e.target.value)}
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
            <div className="flex justify-between border-t border-[#DDD6C5] pt-3 text-[#1C2230] font-semibold">
              <span>Total</span>
              <PriceTag amount={days > 0 ? total : null} />
            </div>
          </div>
          <p className="text-xs font-medium text-[#8A5A12]">
            Deposit and rental fee are settled directly with the seller and recorded on the booking.
          </p>
          <Button type="submit" disabled={submitting} className="w-full">
            {submitting ? 'Submitting...' : terms.bookingMode === 'instant' ? 'Confirm booking' : 'Submit booking request'}
          </Button>
        </Card>
      </form>
    </div>
  );
}
