import { useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';
import toast from 'react-hot-toast';
import { customOrdersApi } from '../../custom-orders/api';
import { ordersApi } from '../../orders/api';
import { sellerApi } from '../api';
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
  Select,
  Stepper,
} from '../../../shared/components';

const STEPS = ['Request', 'Review', 'Design', 'Quote', 'Deposit', 'Production', 'Delivery'];
const STEP_MAP = {
  request_submitted: 0, under_review: 1, design_in_progress: 2,
  quote_sent: 3, quote_accepted: 4, deposit_paid: 4,
  in_production: 5, ready: 5, delivered: 6, completed: 6,
};

export default function SellerCustomRequestDetailPage() {
  const { id } = useParams();
  const [detail, setDetail] = useState(null);
  const [contacts, setContacts] = useState([]);
  const [payments, setPayments] = useState([]);
  const [designerId, setDesignerId] = useState('');
  const [tailorId, setTailorId] = useState('');
  const [sketchFiles, setSketchFiles] = useState([]);
  const [lineItems, setLineItems] = useState([
    { label: 'Design fee', category: 'design', amount: '' },
    { label: 'Fabric', category: 'fabric', amount: '' },
    { label: 'Tailoring', category: 'tailoring', amount: '' },
    { label: 'Delivery', category: 'delivery', amount: '' },
  ]);
  const [depositPct, setDepositPct] = useState('40');
  const [prodStage, setProdStage] = useState('fabric_cut');
  const [prodPhotos, setProdPhotos] = useState([]);
  const [prodNote, setProdNote] = useState('');
  const [loading, setLoading] = useState(true);

  const load = () => {
    setLoading(true);
    Promise.all([
      customOrdersApi.getRequestDetail(id),
      sellerApi.getContacts().catch(() => ({ data: [] })),
      ordersApi.getPaymentsForRef('custom_request', id).catch(() => ({ data: [] })),
    ])
      .then(([dRes, cRes, pRes]) => {
        setDetail(dRes.data);
        setContacts(cRes.data || []);
        setPayments(pRes.data || []);
        setDesignerId(dRes.data?.designerContactId || '');
        setTailorId(dRes.data?.tailorContactId || '');
      })
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    load();
  }, [id]);

  const handleAssignContacts = async () => {
    try {
      await customOrdersApi.reviewRequest(id, {
        action: 'accept',
        designerContactId: designerId || undefined,
        tailorContactId: tailorId || undefined,
      });
      toast.success('Contacts recorded & request under review');
      load();
    } catch (err) {
      toast.error(err.message || 'Failed');
    }
  };

  const handleUploadSketch = async () => {
    if (sketchFiles.length === 0) return toast.error('Add at least one sketch file');
    try {
      await customOrdersApi.uploadRevision(id, { files: sketchFiles });
      toast.success('Design sketch uploaded');
      setSketchFiles([]);
      load();
    } catch (err) {
      toast.error(err.message || 'Failed');
    }
  };

  const handleSendQuote = async (e) => {
    e.preventDefault();
    try {
      const cleaned = lineItems
        .filter((li) => li.label && Number(li.amount) >= 0)
        .map((li) => ({ ...li, amount: Number(li.amount) || 0 }));
      await customOrdersApi.sendQuote(id, {
        lineItems: cleaned,
        depositPercentage: Number(depositPct),
        isAmendment: Boolean(detail?.acceptedQuoteId),
      });
      toast.success('Quote sent to buyer');
      load();
    } catch (err) {
      toast.error(err.message || 'Could not send quote');
    }
  };

  const handlePostProduction = async (e) => {
    e.preventDefault();
    try {
      await customOrdersApi.postProduction(id, {
        stage: prodStage,
        photos: prodPhotos,
        note: prodNote,
      });
      toast.success('Production update posted');
      setProdPhotos([]);
      setProdNote('');
      load();
    } catch (err) {
      toast.error(err.message || 'Could not post production update');
    }
  };

  if (loading) return <CaseDetailSkeleton />;
  if (!detail) return <EmptyState title="Custom request not found" />;

  const designers = contacts.filter((c) => c.role === 'designer');
  const tailors = contacts.filter((c) => c.role === 'tailor');
  const quoteTotal = lineItems.reduce((s, li) => s + (Number(li.amount) || 0), 0);

  return (
    <div className="space-y-6">
      <PageHeader
        title={`Custom #${detail.requestNumber}: ${detail.brief?.garmentType}`}
        subtitle={`Buyer: ${detail.buyer?.fullName || '[BUYER]'}`}
        actions={<Badge status={detail.status} />}
      />

      <Stepper steps={STEPS} currentIndex={STEP_MAP[detail.status] ?? 0} />

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        {/* Private Contacts + Design Upload */}
        <div className="space-y-4">
          <Card className="space-y-3">
            <h2 className="font-heading text-base font-semibold text-[#1F2F5C]">
              Assign private designer &amp; tailor contacts
            </h2>
            <p className="text-xs text-[#4A4F5B]">
              Contacts have no platform accounts and are never visible to the buyer.
            </p>
            <Select label="Designer" value={designerId} onChange={(e) => setDesignerId(e.target.value)}>
              <option value="">Select designer</option>
              {designers.map((d) => <option key={d._id} value={d._id}>{d.name} ({d.phone})</option>)}
            </Select>
            <Select label="Tailor" value={tailorId} onChange={(e) => setTailorId(e.target.value)}>
              <option value="">Select tailor</option>
              {tailors.map((t) => <option key={t._id} value={t._id}>{t.name} ({t.phone})</option>)}
            </Select>
            <Button onClick={handleAssignContacts}>Save contacts &amp; review</Button>
          </Card>

          <Card className="space-y-4">
            <h2 className="font-heading text-base font-semibold text-[#1F2F5C]">Upload design sketches</h2>
            <ImageUploader label="Design sketch files" images={sketchFiles} onChange={setSketchFiles} max={5} />
            <Button onClick={handleUploadSketch}>Upload revision</Button>
          </Card>
        </div>

        {/* Quote Builder + Payment Confirmation + Production Updates */}
        <div className="space-y-4">
          <Card>
            <form onSubmit={handleSendQuote} className="space-y-3">
              <h2 className="font-heading text-base font-semibold text-[#1F2F5C]">Quote builder</h2>
              {lineItems.map((li, idx) => (
                <div key={idx} className="grid grid-cols-2 gap-2">
                  <Input
                    label="Line item"
                    value={li.label}
                    onChange={(e) => {
                      const next = [...lineItems];
                      next[idx] = { ...next[idx], label: e.target.value };
                      setLineItems(next);
                    }}
                  />
                  <Input
                    label="Amount (ETB)"
                    type="number"
                    min="0"
                    value={li.amount}
                    onChange={(e) => {
                      const next = [...lineItems];
                      next[idx] = { ...next[idx], amount: e.target.value };
                      setLineItems(next);
                    }}
                  />
                </div>
              ))}
              <Input
                label="Deposit % (30–50%)"
                type="number"
                min="30"
                max="50"
                value={depositPct}
                onChange={(e) => setDepositPct(e.target.value)}
              />
              <div className="flex justify-between text-sm font-semibold">
                <span>Total quote</span>
                <PriceTag amount={quoteTotal} />
              </div>
              <Button type="submit">Send quote to buyer</Button>
            </form>
          </Card>

          {payments.length > 0 && (
            <Card className="space-y-3">
              <h2 className="font-heading text-base font-semibold text-[#1F2F5C]">Recorded payments</h2>
              {payments.map((p) => (
                <div key={p._id} className="flex items-center justify-between rounded-[8px] border border-[#EDE5D4] bg-[#F6F1E7] p-3 text-sm">
                  <div>
                    <p className="font-semibold capitalize">{p.milestone} — <PriceTag amount={p.amount} /></p>
                    <Badge status={p.status} />
                  </div>
                  {['pending', 'marked_paid'].includes(p.status) && (
                    <Button
                      variant="success"
                      onClick={() => ordersApi.confirmPayment(p._id, { sellerNote: 'Confirmed' }).then(load)}
                    >
                      Confirm receipt
                    </Button>
                  )}
                </div>
              ))}
            </Card>
          )}

          <Card>
            <form onSubmit={handlePostProduction} className="space-y-3">
              <h2 className="font-heading text-base font-semibold text-[#1F2F5C]">Production updates</h2>
              <Select
                label="Stage"
                value={prodStage}
                onChange={(e) => setProdStage(e.target.value)}
                options={[
                  { value: 'fabric_cut', label: 'Fabric cut' },
                  { value: 'sewing', label: 'Sewing' },
                  { value: 'finishing', label: 'Finishing' },
                  { value: 'fitting', label: 'Fitting appointment' },
                  { value: 'alteration', label: 'Alteration' },
                  { value: 'ready', label: 'Ready for delivery' },
                ]}
              />
              <Input label="Tailor note" value={prodNote} onChange={(e) => setProdNote(e.target.value)} />
              <ImageUploader label="Tailor progress photos" images={prodPhotos} onChange={setProdPhotos} max={4} />
              <div className="flex flex-wrap gap-2">
                <Button type="submit">Post update</Button>
                {detail.status === 'ready' && (
                  <Button
                    variant="teal"
                    onClick={() => customOrdersApi.markDelivered(id, {}).then(() => { toast.success('Marked delivered'); load(); })}
                  >
                    Mark delivered
                  </Button>
                )}
              </div>
            </form>
          </Card>
        </div>
      </div>
    </div>
  );
}
