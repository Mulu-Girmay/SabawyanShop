import { useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';
import toast from 'react-hot-toast';
import { ordersApi } from '../api';
import { Badge, Button, Card, Input, PageHeader, PaymentSkeleton, PriceTag } from '../../../shared/components';

export default function PaymentInstructionsPage() {
  const { id } = useParams();
  const [order, setOrder] = useState(null);
  const [payments, setPayments] = useState([]);
  const [proofUrl, setProofUrl] = useState('');
  const [note, setNote] = useState('');
  const [loading, setLoading] = useState(true);

  const load = () => {
    setLoading(true);
    Promise.all([
      ordersApi.getOrder(id),
      ordersApi.getPaymentsForRef('order', id),
    ])
      .then(([oRes, pRes]) => {
        setOrder(oRes.data);
        setPayments(pRes.data || []);
      })
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    load();
  }, [id]);

  const handleMarkPaid = async (paymentId) => {
    try {
      await ordersApi.markPaymentPaid(paymentId, {
        proofFiles: proofUrl ? [proofUrl] : [],
        buyerNote: note,
      });
      toast.success('Marked as paid; awaiting seller confirmation');
      load();
    } catch (err) {
      toast.error(err.message || 'Failed');
    }
  };

  if (loading) return <PaymentSkeleton />;

  const accepted = order?.seller?.sellerProfile?.acceptedPaymentMethods || [];

  return (
    <div className="space-y-6">
      <PageHeader
        title="Payment instructions"
        subtitle="Settle directly with the seller outside the platform, then click 'I have paid'."
      />

      {order && (
        <>
          <Card className="space-y-3">
            <p className="text-sm font-semibold">
              Order #{order.orderNumber} — Amount due: <PriceTag amount={order.total} />
            </p>
            <h2 className="font-heading text-base font-semibold text-[#1F2F5C]">Seller payment details</h2>
            {accepted.length === 0 ? (
              <p className="text-xs text-[#4A4F5B]">
                Message the seller for account details ({order.paymentMethod}).
              </p>
            ) : (
              <div className="space-y-2 text-sm">
                {accepted.map((m, idx) => (
                  <div key={idx} className="rounded-[8px] border border-[#EDE5D4] bg-[#F6F1E7] p-3">
                    <p className="text-xs font-semibold uppercase text-[#1F2F5C]">{m.method}</p>
                    <p>{m.bankName} — {m.accountName} — {m.accountNumber}</p>
                    {m.instructions && <p className="text-xs text-[#4A4F5B]">{m.instructions}</p>}
                  </div>
                ))}
              </div>
            )}
          </Card>

          {payments.map((p) => (
            <Card key={p._id} className="space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-sm font-semibold capitalize">
                  {p.method} (<PriceTag amount={p.amount} />)
                </span>
                <Badge status={p.status} />
              </div>

              {p.status === 'pending' && (
                <div className="space-y-3 pt-2">
                  <Input
                    label="Receipt photo URL (optional)"
                    type="url"
                    value={proofUrl}
                    onChange={(e) => setProofUrl(e.target.value)}
                    placeholder="https://..."
                  />
                  <Input
                    label="Transfer reference / note"
                    value={note}
                    onChange={(e) => setNote(e.target.value)}
                  />
                  <Button onClick={() => handleMarkPaid(p._id)}>I have paid</Button>
                </div>
              )}
            </Card>
          ))}
        </>
      )}
    </div>
  );
}

