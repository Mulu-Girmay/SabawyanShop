import { useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';
import { useSelector } from 'react-redux';
import toast from 'react-hot-toast';
import { customOrdersApi } from '../api';
import { chatApi } from '../../chat/api';
import { ordersApi } from '../../orders/api';
import {
  BackButton,
  Button,
  Card,
  ChatBubble,
  CaseDetailSkeleton,
  EmptyState,
  PriceTag,
  Stepper,
} from '../../../shared/components';

const STEPS = ['Request', 'Review', 'Design', 'Quote', 'Deposit', 'Production', 'Delivery'];
const STATUS_TO_STEP = {
  request_submitted: 0,
  under_review: 1,
  design_in_progress: 2,
  quote_sent: 3,
  quote_accepted: 4,
  deposit_paid: 4,
  in_production: 5,
  ready: 5,
  delivered: 6,
  completed: 6,
};

export default function CustomRequestDetailPage() {
  const { id } = useParams();
  const userId = useSelector((s) => s.auth.user?._id || s.auth.user?.id);
  const [detail, setDetail] = useState(null);
  const [messages, setMessages] = useState([]);
  const [convId, setConvId] = useState(null);
  const [msgText, setMsgText] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const load = () => {
    setLoading(true);
    customOrdersApi
      .getRequestDetail(id)
      .then(async (res) => {
        setDetail(res.data);
        const sellerId = res.data?.seller?._id || res.data?.seller;
        if (sellerId) {
          const conv = await chatApi.createOrGetConversation({
            participantId: sellerId,
            type: 'custom_request',
            refType: 'CustomRequest',
            refId: id,
          }).catch(() => null);
          if (conv?.data?._id) {
            setConvId(conv.data._id);
            const mRes = await chatApi.getMessages(conv.data._id).catch(() => ({ data: [] }));
            setMessages(mRes.data || []);
          }
        }
      })
      .catch((err) => setError(err.message || 'Custom request not found'))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    load();
  }, [id]);

  const handleRevisionDecision = async (revId, decision) => {
    try {
      await customOrdersApi.respondRevision(id, revId, { decision });
      toast.success(decision === 'approved' ? 'Design approved' : 'Changes requested');
      load();
    } catch (err) {
      toast.error(err.message || 'Failed');
    }
  };

  const handleQuoteDecision = async (quoteId, decision) => {
    try {
      await customOrdersApi.respondQuote(id, quoteId, { decision, paymentMethod: 'telebirr' });
      toast.success(decision === 'accepted' ? 'Quote accepted' : 'Quote declined');
      load();
    } catch (err) {
      toast.error(err.message || 'Failed');
    }
  };

  const handleMarkDepositPaid = async () => {
    try {
      const payRes = await ordersApi.getPaymentsForRef('custom_request', id);
      const pending = (payRes.data || []).find((p) => p.status === 'pending');
      if (!pending) return toast.error('No pending deposit payment found');
      await ordersApi.markPaymentPaid(pending._id, { buyerNote: 'Deposit sent' });
      toast.success('Deposit marked paid; awaiting seller confirmation');
      load();
    } catch (err) {
      toast.error(err.message || 'Failed');
    }
  };

  const handleSendMessage = async (e) => {
    e.preventDefault();
    if (!msgText.trim() || !convId) return;
    try {
      const res = await chatApi.sendMessage(convId, { content: msgText });
      setMessages((prev) => [...prev, res.data]);
      setMsgText('');
    } catch (err) {
      toast.error(err.message || 'Could not send message');
    }
  };

  if (loading) return <CaseDetailSkeleton />;
  if (error || !detail) return <EmptyState title="Custom request unavailable" description={error} />;

  const stepIndex = STATUS_TO_STEP[detail.status] ?? 0;
  const latestRevision = detail.revisions?.[detail.revisions.length - 1];
  const latestQuote = detail.quotes?.[0];

  return (
    <div className="space-y-6">
      <div className="space-y-3">
        <div className="flex items-center gap-3">
          <BackButton fallbackTo="/account/custom" />
          <h1 className="font-heading text-2xl font-semibold text-[#1F2F5C] sm:text-3xl">
            Custom request: {detail.brief?.garmentType || '[GARMENT]'}
          </h1>
        </div>
        <Stepper steps={STEPS} currentIndex={stepIndex} />
      </div>

      {/* Reference 2-column layout matching Screenshot 3 */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-[1.6fr_1fr]">
        {/* Left thread + design approval card */}
        <Card className="flex flex-col justify-between space-y-4">
          <div className="space-y-4">
            {messages.map((m) => (
              <ChatBubble
                key={m._id}
                message={m}
                isMine={(m.sender?._id || m.sender) === userId}
              />
            ))}

            {latestRevision && (
              <div className="space-y-3">
                <div className="aspect-[16/10] w-full max-w-sm overflow-hidden rounded-[8px] border border-[#DDD6C5] bg-[#E3E9F4]">
                  {latestRevision.files?.[0] ? (
                    <img
                      src={latestRevision.files[0]}
                      alt={`Design round ${latestRevision.round}`}
                      loading="lazy"
                      className="h-full w-full object-cover"
                    />
                  ) : (
                    <div className="flex h-full items-center justify-center text-xs text-[#3B5B92]">
                      [DESIGN SKETCH]
                    </div>
                  )}
                </div>

                {latestRevision.status === 'pending' && (
                  <div className="rounded-[12px] border border-[#3B5B92] bg-white p-4">
                    <p className="text-xs font-semibold text-[#1F2F5C]">
                      Design approval, round {latestRevision.round} of {detail.includedRevisions}
                    </p>
                    <div className="mt-3 flex flex-wrap gap-2">
                      <Button onClick={() => handleRevisionDecision(latestRevision._id, 'approved')}>
                        Approve design
                      </Button>
                      <Button
                        variant="outline"
                        onClick={() => handleRevisionDecision(latestRevision._id, 'changes_requested')}
                      >
                        Request changes
                      </Button>
                    </div>
                  </div>
                )}
              </div>
            )}

            {detail.productionUpdates?.length > 0 && (
              <div className="space-y-2 border-t border-[#EDE5D4] pt-3">
                <p className="text-xs font-semibold uppercase text-[#4A4F5B]">Production updates</p>
                {detail.productionUpdates.map((u) => (
                  <div key={u._id} className="rounded-[8px] bg-[#F6F1E7] p-3 text-sm">
                    <p className="font-semibold capitalize text-[#1F2F5C]">{u.stage.replace(/_/g, ' ')}</p>
                    <p className="text-xs text-[#4A4F5B]">{u.note}</p>
                  </div>
                ))}
              </div>
            )}
          </div>

          <form onSubmit={handleSendMessage} className="flex gap-2 border-t border-[#EDE5D4] pt-4">
            <label htmlFor="cr-msg" className="sr-only">Write a message</label>
            <input
              id="cr-msg"
              type="text"
              value={msgText}
              onChange={(e) => setMsgText(e.target.value)}
              placeholder="Write a message"
              className="min-h-[44px] flex-1 rounded-[8px] border border-[#DDD6C5] px-3 text-sm"
            />
            <Button type="submit">Send</Button>
          </form>
        </Card>

        {/* Right Brief + Quote cards */}
        <div className="space-y-4">
          <Card className="space-y-2 text-sm">
            <h2 className="font-heading text-lg font-semibold text-[#1F2F5C]">Brief</h2>
            <p className="text-[#4A4F5B]">
              Event date: {detail.brief?.eventDate ? new Date(detail.brief.eventDate).toLocaleDateString() : '[DATE]'}
            </p>
            <p className="text-[#4A4F5B]">
              Budget: {detail.brief?.budgetRange?.min ? `${detail.brief.budgetRange.min} - ${detail.brief.budgetRange.max} ETB` : '[ETB RANGE]'}
            </p>
            <p className="text-[#4A4F5B]">
              Fabric: {detail.brief?.fabricPreferences || '[FABRIC]'}
            </p>
            <p className="text-[#4A4F5B]">
              Measurements: {detail.inPersonMeasurement ? 'In-person with tailor' : detail.measurementsSnapshot ? 'Saved profile' : '[MEASUREMENTS]'}
            </p>
          </Card>

          <Card className="space-y-3 text-sm">
            <h2 className="font-heading text-lg font-semibold text-[#1F2F5C]">Quote</h2>
            {latestQuote ? (
              <div className="space-y-1.5 text-[#4A4F5B]">
                {latestQuote.lineItems?.map((li, idx) => (
                  <div key={idx} className="flex justify-between">
                    <span>{li.label}</span>
                    <PriceTag amount={li.amount} />
                  </div>
                ))}
                <div className="flex justify-between border-t border-[#EDE5D4] pt-2 font-semibold text-[#1C2230]">
                  <span>Total</span>
                  <PriceTag amount={latestQuote.total} />
                </div>
                {latestQuote.status === 'sent' && (
                  <div className="flex gap-2 pt-2">
                    <Button onClick={() => handleQuoteDecision(latestQuote._id, 'accepted')}>
                      Accept quote
                    </Button>
                    <Button variant="outline" onClick={() => handleQuoteDecision(latestQuote._id, 'declined')}>
                      Decline
                    </Button>
                  </div>
                )}
                {detail.status === 'quote_accepted' && (
                  <Button onClick={handleMarkDepositPaid} className="w-full">
                    I have paid deposit ({latestQuote.depositAmount} ETB)
                  </Button>
                )}
              </div>
            ) : (
              <div className="space-y-1 text-[#4A4F5B]">
                <p>Design fee [ETB]</p>
                <p>Fabric [ETB]</p>
                <p>Tailoring [ETB]</p>
                <p>Delivery [ETB]</p>
              </div>
            )}

            <p className="pt-2 text-xs font-medium text-[#8A5A12]">
              Payments are settled directly with the seller and recorded here.
            </p>
          </Card>

          {['ready', 'delivered'].includes(detail.status) && (
            <Button
              variant="success"
              className="w-full"
              onClick={() => customOrdersApi.confirmComplete(id).then(load)}
            >
              Confirm delivery &amp; completion
            </Button>
          )}
        </div>
      </div>
    </div>
  );
}
