import { useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';
import toast from 'react-hot-toast';
import { ordersApi } from '../../orders/api';
import {
  Badge,
  Button,
  Card,
  CaseDetailSkeleton,
  EmptyState,
  Input,
  PageHeader,
  PriceTag,
  Stepper,
} from '../../../shared/components';
import { formatDate } from '../../../shared/utils/formatters';

const ORDER_STEPS = ['Pending', 'Paid', 'Confirmed', 'Shipped', 'Delivered', 'Completed'];
const STEP_MAP = {
  pending: 0, paid: 1, confirmed: 2, processing: 2, shipped: 3, delivered: 4, completed: 5,
};

export default function SellerOrderDetailPage() {
  const { id } = useParams();
  const [order, setOrder] = useState(null);
  const [payments, setPayments] = useState([]);
  const [trackingNumber, setTrackingNumber] = useState('');
  const [trackingCompany, setTrackingCompany] = useState('');
  const [sellerNote, setSellerNote] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const load = () => {
    setLoading(true);
    setError('');
    Promise.all([
      ordersApi.getOrder(id),
      ordersApi.getPaymentsForRef('order', id).catch(() => ({ data: [] })),
    ])
      .then(([oRes, pRes]) => {
        setOrder(oRes.data);
        setPayments(pRes.data || []);
        setTrackingNumber(oRes.data?.trackingNumber || '');
        setTrackingCompany(oRes.data?.trackingCompany || '');
      })
      .catch((err) => setError(err.message || 'Order not found'))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    load();
  }, [id]);

  const handleConfirmPayment = async (paymentId) => {
    try {
      await ordersApi.confirmPayment(paymentId, { sellerNote });
      toast.success('Payment receipt confirmed');
      load();
    } catch (err) {
      toast.error(err.message || 'Could not confirm receipt');
    }
  };

  const handleStatusUpdate = async (nextStatus) => {
    try {
      await ordersApi.updateOrderStatus(id, {
        status: nextStatus,
        trackingNumber: trackingNumber || undefined,
        trackingCompany: trackingCompany || undefined,
        note: sellerNote || undefined,
      });
      toast.success(`Order updated to ${nextStatus}`);
      load();
    } catch (err) {
      toast.error(err.message || 'Could not update status');
    }
  };

  if (loading) return <CaseDetailSkeleton />;
  if (error || !order) return <EmptyState title="Order unavailable" description={error} />;

  return (
    <div className="space-y-6">
      <PageHeader
        title={`Order #${order.orderNumber}`}
        subtitle={`Placed ${formatDate(order.createdAt)} | Buyer: ${order.buyer?.fullName || '[BUYER]'}`}
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <Badge status={order.status} />
            <Badge status={order.paymentStatus} />
          </div>
        }
      />

      <Stepper steps={ORDER_STEPS} currentIndex={STEP_MAP[order.status] ?? 0} />

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-[1.4fr_1fr]">
        <div className="space-y-4">
          <Card className="space-y-3">
            <h2 className="font-heading text-lg font-semibold text-[#1F2F5C]">Items &amp; totals</h2>
            {order.items?.map((item, idx) => (
              <div key={idx} className="flex justify-between border-t border-[#EDE5D4] pt-2 text-sm">
                <span>
                  {item.name} {item.variantLabel ? `(${item.variantLabel})` : ''} × {item.quantity}
                </span>
                <PriceTag amount={item.total} />
              </div>
            ))}
            <div className="space-y-1 border-t border-[#DDD6C5] pt-3 text-sm">
              <div className="flex justify-between text-[#4A4F5B]">
                <span>Subtotal</span>
                <PriceTag amount={order.subtotal} />
              </div>
              <div className="flex justify-between text-[#4A4F5B]">
                <span>Delivery</span>
                <PriceTag amount={order.shippingCost} />
              </div>
              <div className="flex justify-between text-[#4A4F5B]">
                <span>Platform fee (added to ledger on completion)</span>
                <PriceTag amount={order.platformFee} />
              </div>
              <div className="flex justify-between pt-1 font-semibold text-[#1C2230]">
                <span>Buyer total</span>
                <PriceTag amount={order.total} />
              </div>
            </div>
          </Card>

          <Card className="space-y-3">
            <h2 className="font-heading text-lg font-semibold text-[#1F2F5C]">
              Payment records (off-platform settlement)
            </h2>
            {payments.length === 0 ? (
              <p className="text-sm text-[#4A4F5B]">No payment records yet.</p>
            ) : (
              payments.map((p) => (
                <div key={p._id} className="space-y-3 rounded-[8px] border border-[#EDE5D4] bg-[#F6F1E7] p-4 text-sm">
                  <div className="flex items-center justify-between">
                    <span className="font-semibold capitalize">{p.method} — <PriceTag amount={p.amount} /></span>
                    <Badge status={p.status} />
                  </div>
                  {p.buyerNote && <p className="text-xs text-[#4A4F5B]">Buyer note: {p.buyerNote}</p>}
                  {p.proofFiles?.length > 0 && (
                    <div className="flex flex-wrap gap-2">
                      {p.proofFiles.map((url, idx) => (
                        <a
                          key={idx}
                          href={url}
                          target="_blank"
                          rel="noreferrer"
                          className="text-xs font-semibold text-[#1F2F5C] underline"
                        >
                          View receipt proof {idx + 1}
                        </a>
                      ))}
                    </div>
                  )}
                  {['pending', 'marked_paid'].includes(p.status) && (
                    <Button variant="success" onClick={() => handleConfirmPayment(p._id)}>
                      Confirm receipt
                    </Button>
                  )}
                </div>
              ))
            )}
          </Card>
        </div>

        <div className="space-y-4">
          <Card className="space-y-2 text-sm">
            <h2 className="font-heading text-lg font-semibold text-[#1F2F5C]">Delivery details</h2>
            <p className="capitalize"><strong>Method:</strong> {order.deliveryType}</p>
            <p><strong>Recipient:</strong> {order.shippingAddress?.name || order.buyer?.fullName}</p>
            <p><strong>Phone:</strong> {order.shippingAddress?.phone || order.buyer?.phone || '—'}</p>
            <p className="text-[#4A4F5B]">
              {[
                order.shippingAddress?.address,
                order.shippingAddress?.subCity,
                order.shippingAddress?.city,
                order.shippingAddress?.country,
              ]
                .filter(Boolean)
                .join(', ') || 'Pickup'}
            </p>
            {order.shippingAddress?.landmark && (
              <p className="text-xs text-[#4A4F5B]">Landmark: {order.shippingAddress.landmark}</p>
            )}
          </Card>

          <Card className="space-y-4">
            <h2 className="font-heading text-lg font-semibold text-[#1F2F5C]">Fulfillment actions</h2>
            <Input
              label="Courier / delivery method"
              value={trackingCompany}
              onChange={(e) => setTrackingCompany(e.target.value)}
              placeholder="Own courier, DHL, EMS..."
            />
            <Input
              label="Tracking / reference number"
              value={trackingNumber}
              onChange={(e) => setTrackingNumber(e.target.value)}
            />
            <Input
              label="Note"
              value={sellerNote}
              onChange={(e) => setSellerNote(e.target.value)}
            />

            <div className="flex flex-wrap gap-2">
              {['pending', 'paid'].includes(order.status) && (
                <Button onClick={() => handleStatusUpdate('confirmed')}>Confirm order</Button>
              )}
              {['paid', 'confirmed', 'processing'].includes(order.status) && (
                <Button onClick={() => handleStatusUpdate('shipped')}>Mark shipped</Button>
              )}
              {order.status === 'shipped' && (
                <Button variant="teal" onClick={() => handleStatusUpdate('delivered')}>Mark delivered</Button>
              )}
              {order.status === 'delivered' && (
                <Button variant="success" onClick={() => handleStatusUpdate('completed')}>Mark completed</Button>
              )}
            </div>
          </Card>
        </div>
      </div>
    </div>
  );
}
