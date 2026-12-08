import { useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';
import toast from 'react-hot-toast';
import { rentalsApi } from '../api';
import { ordersApi } from '../../orders/api';
import { disputesApi } from '../../disputes/api';
import {
  Badge,
  Button,
  Card,
  CaseDetailSkeleton,
  EmptyState,
  ImageUploader,
  Input,
  PageHeader,
  PriceTag,
  Stepper,
} from '../../../shared/components';
import { formatDate } from '../../../shared/utils/formatters';

const RENTAL_STEPS = ['Requested', 'Approved', 'Paid', 'Handed over', 'Active', 'Returned', 'Completed'];
const STEP_MAP = {
  requested: 0, approved: 1, paid: 2, handed_over: 3, active: 4, return_due: 4, returned: 5, inspected: 6, completed: 6,
};

export default function RentalDetailPage() {
  const { id } = useParams();
  const [booking, setBooking] = useState(null);
  const [payments, setPayments] = useState([]);
  const [photos, setPhotos] = useState([]);
  const [extendDate, setExtendDate] = useState('');
  const [disputeReason, setDisputeReason] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const load = () => {
    setLoading(true);
    Promise.all([
      rentalsApi.getBooking(id),
      ordersApi.getPaymentsForRef('booking', id).catch(() => ({ data: [] })),
    ])
      .then(([bRes, pRes]) => {
        setBooking(bRes.data);
        setPayments(pRes.data || []);
      })
      .catch((err) => setError(err.message || 'Booking not found'))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    load();
  }, [id]);

  const handleMarkPaid = async (paymentId) => {
    try {
      await ordersApi.markPaymentPaid(paymentId, { buyerNote: 'Rental & deposit sent' });
      toast.success('Marked as paid; awaiting seller confirmation');
      load();
    } catch (err) {
      toast.error(err.message || 'Failed');
    }
  };

  const handleHandover = async () => {
    try {
      await rentalsApi.recordHandover(id, { photos, notes: 'Renter handover check' });
      toast.success('Handover checklist recorded');
      setPhotos([]);
      load();
    } catch (err) {
      toast.error(err.message || 'Failed');
    }
  };

  const handleReturn = async () => {
    try {
      await rentalsApi.recordReturn(id, { photos, notes: 'Renter returned item' });
      toast.success('Return recorded; seller will inspect');
      setPhotos([]);
      load();
    } catch (err) {
      toast.error(err.message || 'Failed');
    }
  };

  const handleExtend = async (e) => {
    e.preventDefault();
    try {
      await rentalsApi.requestExtension(id, { requestedEndDate: extendDate });
      toast.success('Extension requested');
      setExtendDate('');
      load();
    } catch (err) {
      toast.error(err.message || 'Could not request extension');
    }
  };

  const handleDispute = async (e) => {
    e.preventDefault();
    try {
      await disputesApi.openDispute({
        refType: 'booking',
        refId: booking._id,
        category: 'deposit',
        reason: disputeReason,
      });
      toast.success('Dispute opened');
      setDisputeReason('');
      load();
    } catch (err) {
      toast.error(err.message || 'Failed');
    }
  };

  if (loading) return <CaseDetailSkeleton />;
  if (error || !booking) return <EmptyState title="Rental unavailable" description={error} />;

  return (
    <div className="space-y-6">
      <PageHeader
        title={`Rental #${booking.bookingNumber}`}
        subtitle={`${booking.listing?.title || '[LISTING]'} | ${formatDate(booking.startDate)} – ${formatDate(booking.endDate)}`}
        actions={
          <div className="flex flex-wrap gap-2">
            <Badge status={booking.status} />
            <Badge tone="rent">Deposit: {booking.depositStatus}</Badge>
          </div>
        }
      />

      <Stepper steps={RENTAL_STEPS} currentIndex={STEP_MAP[booking.status] ?? 0} />

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <Card className="space-y-3 text-sm">
          <h2 className="font-heading text-lg font-semibold text-[#1F2F5C]">Pricing &amp; deposit</h2>
          <div className="flex justify-between"><span>Rental fee ({booking.days} days)</span><PriceTag amount={booking.rentalFee} /></div>
          <div className="flex justify-between"><span>Cleaning fee</span><PriceTag amount={booking.cleaningFee} /></div>
          <div className="flex justify-between"><span>Delivery fee</span><PriceTag amount={booking.deliveryFee} /></div>
          <div className="flex justify-between"><span>Security deposit ({booking.depositStatus})</span><PriceTag amount={booking.deposit} /></div>
          {booking.depositKeptAmount > 0 && (
            <div className="flex justify-between text-[#B3433F]">
              <span>Deposit deduction claimed</span>
              <PriceTag amount={booking.depositKeptAmount} />
            </div>
          )}
          <div className="flex justify-between border-t border-[#DDD6C5] pt-2 font-semibold">
            <span>Total</span>
            <PriceTag amount={booking.total} />
          </div>

          {payments.map((p) => (
            <div key={p._id} className="mt-3 flex items-center justify-between rounded-[8px] border border-[#EDE5D4] bg-[#F6F1E7] p-3">
              <div>
                <p className="font-semibold capitalize">{p.milestone} ({p.method})</p>
                <Badge status={p.status} />
              </div>
              {p.status === 'pending' && (
                <Button onClick={() => handleMarkPaid(p._id)}>I have paid</Button>
              )}
            </div>
          ))}
        </Card>

        <Card className="space-y-4">
          <h2 className="font-heading text-lg font-semibold text-[#1F2F5C]">Handover &amp; return photos</h2>
          <ImageUploader label="Condition evidence photos" images={photos} onChange={setPhotos} max={6} />
          <div className="flex flex-wrap gap-2">
            {['paid', 'handed_over'].includes(booking.status) && (
              <Button onClick={handleHandover}>Confirm handover condition</Button>
            )}
            {['handed_over', 'active', 'return_due'].includes(booking.status) && (
              <Button variant="teal" onClick={handleReturn}>Mark item returned</Button>
            )}
            {booking.rentToBuy?.eligible && booking.status !== 'completed' && (
              <Button
                variant="ochre"
                onClick={() => rentalsApi.rentToBuy(id).then(() => toast.success('Converted to purchase order'))}
              >
                Convert rent-to-buy (Credit: {booking.rentToBuy.creditedAmount} ETB)
              </Button>
            )}
          </div>
        </Card>
      </div>

      {['paid', 'handed_over', 'active'].includes(booking.status) && (
        <Card>
          <form onSubmit={handleExtend} className="flex flex-wrap items-end gap-3">
            <div className="w-60">
              <Input
                label="Request new return date"
                type="date"
                required
                value={extendDate}
                onChange={(e) => setExtendDate(e.target.value)}
              />
            </div>
            <Button type="submit">Request extension</Button>
          </form>
        </Card>
      )}

      <Card>
        <form onSubmit={handleDispute} className="space-y-3">
          <h2 className="font-heading text-base font-semibold text-[#1F2F5C]">Dispute deposit or condition</h2>
          <textarea
            aria-label="Dispute reason"
            rows={2}
            required
            value={disputeReason}
            onChange={(e) => setDisputeReason(e.target.value)}
            placeholder="Describe any deposit or condition disagreement..."
            className="w-full rounded-[8px] border border-[#DDD6C5] bg-white p-3 text-sm"
          />
          <Button type="submit" variant="danger">Open dispute</Button>
        </form>
      </Card>
    </div>
  );
}
