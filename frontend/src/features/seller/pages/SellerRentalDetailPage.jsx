import { useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';
import toast from 'react-hot-toast';
import { rentalsApi } from '../../rentals/api';
import { ordersApi } from '../../orders/api';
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

export default function SellerRentalDetailPage() {
  const { id } = useParams();
  const [booking, setBooking] = useState(null);
  const [payments, setPayments] = useState([]);
  const [photos, setPhotos] = useState([]);
  const [conditionOk, setConditionOk] = useState(true);
  const [deduction, setDeduction] = useState('0');
  const [damageNotes, setDamageNotes] = useState('');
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

  const handleRespond = async (action) => {
    try {
      await rentalsApi.respondBooking(id, { action });
      toast.success(`Booking ${action}d`);
      load();
    } catch (err) {
      toast.error(err.message || 'Failed');
    }
  };

  const handleConfirmPayment = async (paymentId) => {
    try {
      await ordersApi.confirmPayment(paymentId, { sellerNote: 'Rental & deposit received' });
      toast.success('Rental payment & deposit confirmed');
      load();
    } catch (err) {
      toast.error(err.message || 'Failed');
    }
  };

  const handleInspect = async (e) => {
    e.preventDefault();
    try {
      await rentalsApi.inspectBooking(id, {
        conditionOk,
        deductionAmount: conditionOk ? 0 : Number(deduction) || 0,
        damageNotes,
        evidencePhotos: photos,
      });
      toast.success('Return inspection recorded');
      load();
    } catch (err) {
      toast.error(err.message || 'Inspection failed');
    }
  };

  if (loading) return <CaseDetailSkeleton />;
  if (error || !booking) return <EmptyState title="Booking unavailable" description={error} />;

  return (
    <div className="space-y-6">
      <PageHeader
        title={`Rental #${booking.bookingNumber}`}
        subtitle={`${booking.listing?.title || '[LISTING]'} | Renter: ${booking.renter?.fullName || '[RENTER]'}`}
        actions={
          <div className="flex flex-wrap gap-2">
            <Badge status={booking.status} />
            <Badge tone="rent">Deposit: {booking.depositStatus}</Badge>
          </div>
        }
      />

      <Stepper steps={RENTAL_STEPS} currentIndex={STEP_MAP[booking.status] ?? 0} />

      {booking.status === 'requested' && (
        <Card className="flex flex-wrap items-center justify-between gap-3">
          <p className="text-sm font-medium">
            {formatDate(booking.startDate)} – {formatDate(booking.endDate)} ({booking.days} days)
          </p>
          <div className="flex gap-2">
            <Button variant="success" onClick={() => handleRespond('approve')}>Approve booking</Button>
            <Button variant="danger" onClick={() => handleRespond('decline')}>Decline</Button>
          </div>
        </Card>
      )}

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <Card className="space-y-3 text-sm">
          <h2 className="font-heading text-lg font-semibold text-[#1F2F5C]">Payment &amp; deposit</h2>
          <div className="flex justify-between"><span>Rental fee</span><PriceTag amount={booking.rentalFee} /></div>
          <div className="flex justify-between"><span>Deposit held by seller</span><PriceTag amount={booking.deposit} /></div>
          <div className="flex justify-between"><span>Late fee accrued</span><PriceTag amount={booking.lateFeeAccrued} /></div>

          {payments.map((p) => (
            <div key={p._id} className="flex items-center justify-between rounded-[8px] border border-[#EDE5D4] bg-[#F6F1E7] p-3">
              <div>
                <p className="font-semibold capitalize">{p.milestone} ({p.method})</p>
                <Badge status={p.status} />
              </div>
              {['pending', 'marked_paid'].includes(p.status) && (
                <Button variant="success" onClick={() => handleConfirmPayment(p._id)}>
                  Confirm receipt
                </Button>
              )}
            </div>
          ))}

          {['active', 'handed_over', 'return_due'].includes(booking.status) && (
            <Button
              variant="ochre"
              onClick={() => rentalsApi.accrueLateFee(id).then(() => { toast.success('Late fee checked'); load(); })}
            >
              Check / accrue late fee
            </Button>
          )}
        </Card>

        <Card className="space-y-4">
          <h2 className="font-heading text-lg font-semibold text-[#1F2F5C]">Handover &amp; return inspection</h2>
          <ImageUploader label="Condition evidence photos" images={photos} onChange={setPhotos} max={6} />

          {['paid', 'handed_over'].includes(booking.status) && (
            <Button
              onClick={() => rentalsApi.recordHandover(id, { photos, notes: 'Seller handover check' }).then(() => { toast.success('Handover recorded'); setPhotos([]); load(); })}
            >
              Record handover
            </Button>
          )}

          {['handed_over', 'active', 'return_due'].includes(booking.status) && (
            <Button
              variant="teal"
              onClick={() => rentalsApi.recordReturn(id, { photos, notes: 'Seller received return' }).then(() => { toast.success('Marked returned'); setPhotos([]); load(); })}
            >
              Mark returned
            </Button>
          )}

          {booking.status === 'returned' && (
            <form onSubmit={handleInspect} className="space-y-3 border-t border-[#EDE5D4] pt-3">
              <label className="flex min-h-[44px] items-center gap-2 text-sm font-semibold">
                <input
                  type="checkbox"
                  checked={conditionOk}
                  onChange={(e) => setConditionOk(e.target.checked)}
                  className="h-5 w-5"
                />
                Item returned in good condition (return full deposit)
              </label>
              {!conditionOk && (
                <div className="space-y-3">
                  <Input
                    label="Deposit deduction amount (ETB)"
                    type="number"
                    min="0"
                    max={booking.deposit}
                    value={deduction}
                    onChange={(e) => setDeduction(e.target.value)}
                  />
                  <Input
                    label="Damage / late notes"
                    required
                    value={damageNotes}
                    onChange={(e) => setDamageNotes(e.target.value)}
                  />
                </div>
              )}
              <Button type="submit" variant="success">Complete inspection &amp; set deposit outcome</Button>
            </form>
          )}
        </Card>
      </div>
    </div>
  );
}
